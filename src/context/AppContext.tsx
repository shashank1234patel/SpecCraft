import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  ActivityItem,
  DocumentStatus,
  ProjectData,
  SRSDocument,
  ThemeMode,
  UserProfile,
  UserSettings,
} from '../types/srs';
import { DEFAULT_SETTINGS, claimLegacyWorkspace, clearUserWorkspace, hasUnclaimedLegacyWorkspace, loadActiveProjectId, loadActivities, loadDocuments, loadProjects, loadSettings, saveActiveProjectId, saveActivities, saveDocuments, saveProjects, saveSettings } from '../services/storageService';
import {
  createSrsDocument,
  deleteSrsDocument,
  fetchSrsDocument,
  fetchSrsDocuments,
  updateSrsDocument,
} from '../services/srsDocumentService';
import { checkServerAIStatus } from '../services/aiService';
import { makeId, todayIsoDate } from '../utils/formatDate';
import { generateSRSDocument } from '../utils/generateSRS';
import { getSupabaseClient } from '../lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  workspaceLoading: boolean;
  projects: ProjectData[];
  documents: SRSDocument[];
  documentsLoading: boolean;
  documentsError: string | null;
  documentGenerating: boolean;
  pendingLocalDocuments: number;
  legacyWorkspaceAvailable: boolean;
  importLegacyWorkspace: () => void;
  importingDocuments: boolean;
  importLocalDocuments: () => Promise<void>;
  reloadDocuments: () => void;
  fetchDocument: (id: string) => Promise<SRSDocument | null>;
  activities: ActivityItem[];
  settings: UserSettings;
  activeProjectId: string;
  activeProject: ProjectData | null;
  serverAIConfigured: boolean;
  toasts: ToastMessage[];
  signInWithPassword: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  signUp: (payload: { name: string; email: string; organization?: string; role?: string; password: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (password: string) => Promise<void>;
  updateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  setActiveProjectId: (id: string) => void;
  upsertProject: (project: ProjectData, logLabel?: string) => ProjectData;
  createBlankProject: (overrides?: Partial<ProjectData>) => ProjectData;
  deleteProject: (projectId: string) => void;
  generateDocumentFromProject: (project: ProjectData) => Promise<SRSDocument | null>;
  saveDocument: (doc: SRSDocument, logActivity?: boolean) => Promise<boolean>;
  updateDocumentStatus: (docId: string, status: DocumentStatus) => Promise<void>;
  duplicateDocument: (docId: string) => Promise<SRSDocument | null>;
  deleteDocument: (docId: string) => Promise<boolean>;
  recordExport: (doc: SRSDocument, format: 'pdf' | 'docx') => void;
  resetWorkspace: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

// Keep writes in order when an autosave overlaps a later edit or deletion.
let documentWrites: Promise<void> = Promise.resolve();
function queueDocumentWrite<T>(write: () => Promise<T>): Promise<T> {
  const result = documentWrites.then(write);
  documentWrites = result.then(() => undefined, () => undefined);
  return result;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to access saved documents.';
}

function userProfileFromSupabase(authUser: SupabaseUser): UserProfile {
  const metadata = authUser.user_metadata ?? {};
  return {
    id: authUser.id,
    name: String(metadata.full_name || authUser.email?.split('@')[0] || 'SpecCraft User'),
    email: authUser.email || '',
    role: String(metadata.role || 'Product Builder'),
    organization: String(metadata.organization || 'Independent Team'),
    createdAt: authUser.created_at,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [workspaceUserId, setWorkspaceUserId] = useState<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [documents, setDocuments] = useState<SRSDocument[]>([]);
  const [localDocuments, setLocalDocuments] = useState<SRSDocument[]>([]);
  const localDocumentsRef = useRef<SRSDocument[]>([]);
  const remoteDocumentIdsRef = useRef(new Set<string>());
  const [importingDocuments, setImportingDocuments] = useState(false);
  const importingRef = useRef(false);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [documentGenerating, setDocumentGenerating] = useState(false);
  const generatingRef = useRef(false);
  const [documentLoadVersion, setDocumentLoadVersion] = useState(0);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [activeProjectId, setActiveProjectIdState] = useState('');
  const [legacyWorkspaceAvailable, setLegacyWorkspaceAvailable] = useState(false);
  const [serverAIConfigured, setServerAIConfigured] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const remoteUserId = user?.id ?? null;

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearInMemoryWorkspace = useCallback(() => {
    localDocumentsRef.current = [];
    remoteDocumentIdsRef.current.clear();
    setProjects([]);
    setDocuments([]);
    setLocalDocuments([]);
    setActivities([]);
    setSettings(DEFAULT_SETTINGS);
    setActiveProjectIdState('');
    setDocumentsError(null);
    setDocumentGenerating(false);
    generatingRef.current = false;
    setImportingDocuments(false);
    importingRef.current = false;
    setToasts([]);
    setWorkspaceUserId(null);
  }, []);

  useEffect(() => {
    let active = true;
    let requestId = 0;
    let unsubscribe = () => {};
    try {
      const supabase = getSupabaseClient();
      const resolveUser = async () => {
        const currentRequest = ++requestId;
        setAuthLoading(true);
        try {
          const { data, error } = await supabase.auth.getUser();
          if (error) throw error;
          if (!active || currentRequest !== requestId) return;
          const nextUser = data.user ? userProfileFromSupabase(data.user) : null;
          if (currentUserIdRef.current !== (nextUser?.id ?? null)) {
            clearInMemoryWorkspace();
            currentUserIdRef.current = nextUser?.id ?? null;
          }
          setUser(nextUser);
        } catch (error) {
          if (!active || currentRequest !== requestId) return;
          clearInMemoryWorkspace();
          currentUserIdRef.current = null;
          setUser(null);
          pushToast({ type: 'error', title: 'Could not verify Supabase session', description: errorMessage(error) });
        } finally {
          if (active && currentRequest === requestId) setAuthLoading(false);
        }
      };
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        const sessionUserId = session?.user.id ?? null;
        if (event === 'SIGNED_OUT' || (currentUserIdRef.current && sessionUserId && sessionUserId !== currentUserIdRef.current)) {
          clearInMemoryWorkspace();
          currentUserIdRef.current = null;
          setUser(null);
          setAuthLoading(true);
        }
        window.setTimeout(() => { if (active) void resolveUser(); }, 0);
      });
      unsubscribe = () => subscription.unsubscribe();
      void resolveUser();
    } catch (error) {
      clearInMemoryWorkspace();
      currentUserIdRef.current = null;
      setUser(null);
      setAuthLoading(false);
      pushToast({ type: 'error', title: 'Supabase authentication is not configured', description: errorMessage(error) });
    }
    return () => {
      active = false;
      requestId += 1;
      unsubscribe();
    };
  }, [clearInMemoryWorkspace, pushToast]);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (!authLoading && remoteUserId && workspaceUserId === remoteUserId && !workspaceLoading) {
      saveSettings(remoteUserId, settings);
    }
  }, [authLoading, remoteUserId, settings, workspaceLoading, workspaceUserId]);

  // Check if backend Gemini AI key is configured
  useEffect(() => {
    checkServerAIStatus().then((status) => {
      setServerAIConfigured(status.configured);
      if (!status.configured) {
        setSettings((prev) => (prev.aiMode === 'live' ? { ...prev, aiMode: 'demo' } : prev));
      }
    });
  }, []);

  // Persist collections on change
  useEffect(() => {
    let cancelled = false;
    if (authLoading) {
      setDocumentsLoading(true);
      setWorkspaceLoading(true);
      return;
    }
    if (!remoteUserId) {
      remoteDocumentIdsRef.current.clear();
      clearInMemoryWorkspace();
      setLegacyWorkspaceAvailable(false);
      setWorkspaceLoading(false);
      setDocumentsLoading(false);
      return;
    }
    const userId = remoteUserId;
    setWorkspaceLoading(true);
    setDocumentsLoading(true);
    setDocumentsError(null);
    const userProjects = loadProjects(userId);
    const userDocuments = loadDocuments(userId);
    const selectedProjectId = loadActiveProjectId(userId);
    localDocumentsRef.current = userDocuments;
    setProjects(userProjects);
    setLocalDocuments(userDocuments);
    setActivities(loadActivities(userId));
    setSettings(loadSettings(userId));
    setActiveProjectIdState(userProjects.some((project) => project.id === selectedProjectId)
      ? selectedProjectId
      : userProjects[0]?.id || '');
    setDocuments(userDocuments);
    setWorkspaceUserId(userId);
    setLegacyWorkspaceAvailable(hasUnclaimedLegacyWorkspace());
    setWorkspaceLoading(false);
    remoteDocumentIdsRef.current.clear();
    documentWrites.then(() => fetchSrsDocuments(userId)).then((saved) => {
      if (cancelled || currentUserIdRef.current !== userId) return;
      remoteDocumentIdsRef.current = new Set(saved.map((doc) => doc.id));
      const localOnly = localDocumentsRef.current.filter((doc) => !remoteDocumentIdsRef.current.has(doc.id));
      setDocuments([...saved, ...localOnly]);
    }).catch((error: unknown) => {
      if (cancelled || currentUserIdRef.current !== userId) return;
      setDocuments(localDocumentsRef.current);
      setDocumentsError(`Supabase documents could not be loaded. Showing this account's browser copies only: ${errorMessage(error)}`);
    }).finally(() => {
      if (!cancelled && currentUserIdRef.current === userId) setDocumentsLoading(false);
    });
    return () => { cancelled = true; };
  }, [authLoading, clearInMemoryWorkspace, documentLoadVersion, remoteUserId]);

  const reloadDocuments = useCallback(() => setDocumentLoadVersion((version) => version + 1), []);

  useEffect(() => {
    if (!authLoading && remoteUserId && workspaceUserId === remoteUserId && !workspaceLoading) {
      saveProjects(remoteUserId, projects);
    }
  }, [authLoading, projects, remoteUserId, workspaceLoading, workspaceUserId]);

  useEffect(() => {
    if (!authLoading && remoteUserId && workspaceUserId === remoteUserId && !workspaceLoading) {
      saveActivities(remoteUserId, activities);
    }
  }, [activities, authLoading, remoteUserId, workspaceLoading, workspaceUserId]);

  useEffect(() => {
    if (!authLoading && remoteUserId && workspaceUserId === remoteUserId && !workspaceLoading) {
      saveActiveProjectId(remoteUserId, activeProjectId);
    }
  }, [activeProjectId, authLoading, remoteUserId, workspaceLoading, workspaceUserId]);

  const addActivity = useCallback((item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    if (!remoteUserId || currentUserIdRef.current !== remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) return;
    setActivities((prev) => [
      { ...item, id: makeId('act'), timestamp: new Date().toISOString() },
      ...prev.slice(0, 39),
    ]);
  }, [remoteUserId, workspaceLoading, workspaceUserId]);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const { error } = await getSupabaseClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (payload: { name: string; email: string; organization?: string; role?: string; password: string }) => {
      const { data, error } = await getSupabaseClient().auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: payload.name.trim(),
            organization: payload.organization?.trim() || 'Independent Team',
            role: payload.role?.trim() || 'Product Builder',
          },
        },
      });
      if (error) throw error;
      if (!data.session || !data.user) {
        pushToast({
          type: 'info',
          title: 'Confirm your email',
          description: 'Open the confirmation email, then sign in to access your private workspace.',
        });
        return false;
      }
      pushToast({ type: 'success', title: 'Account created', description: 'Your private workspace is ready.' });
      return true;
    },
    [pushToast]
  );

  const loginWithGoogle = useCallback(async () => {
    const { error } = await getSupabaseClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  }, []);

  const logout = useCallback(async () => {
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) throw error;
    pushToast({ type: 'info', title: 'Signed out' });
  }, [pushToast]);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const completePasswordReset = useCallback(async (password: string) => {
    const { error } = await getSupabaseClient().auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const updateProfile = useCallback(async (
    updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>
  ) => {
    const currentUser = user;
    if (!currentUser) throw new Error('Sign in before updating your profile.');
    const data: { full_name: string; role: string; organization: string } = {
      full_name: updates.name ?? currentUser.name,
      role: updates.role ?? currentUser.role,
      organization: updates.organization ?? currentUser.organization,
    };
    const attributes = updates.email ? { email: updates.email.trim(), data } : { data };
    const { data: result, error } = await getSupabaseClient().auth.updateUser(attributes);
    if (error) throw error;
    if (result.user) setUser(userProfileFromSupabase(result.user));
    pushToast({ type: 'success', title: 'Profile updated' });
  }, [pushToast, user]);

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const setActiveProjectId = useCallback((id: string) => {
    if (!remoteUserId || currentUserIdRef.current !== remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) return;
    setActiveProjectIdState(id);
  }, [remoteUserId, workspaceLoading, workspaceUserId]);

  const createBlankProject = useCallback(
    (overrides?: Partial<ProjectData>): ProjectData => {
      const now = new Date().toISOString();
      return {
        id: makeId('proj'),
        name: '',
        description: '',
        type: 'Web Application',
        category: 'SaaS / Productivity',
        owner: user?.name || '',
        version: '1.0',
        creationDate: todayIsoDate(),
        updatedAt: now,
        objectives: {
          purpose: '',
          problemsSolved: '',
          expectedOutcomes: '',
          goals: [],
        },
        targetAudience: '',
        userRoles: [],
        scope: {
          included: [],
          excluded: [],
          boundaries: '',
          limitations: '',
        },
        functionalRequirements: [],
        nonFunctionalRequirements: [],
        technical: {
          frontend: '',
          backend: '',
          database: '',
          hosting: '',
          languages: '',
          externalApis: '',
          integrations: '',
        },
        system: {
          hardware: '',
          software: '',
          network: '',
          browsers: '',
          operatingSystems: '',
        },
        interfaces: {
          userInterface: '',
          hardwareInterface: '',
          softwareInterface: '',
          communicationInterface: '',
        },
        assumptions: [],
        futureEnhancements: [],
        ...overrides,
      };
    },
    [user]
  );

  const upsertProject = useCallback(
    (project: ProjectData, logLabel?: string): ProjectData => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) {
        return project;
      }
      const updated = { ...project, updatedAt: new Date().toISOString() };
      let existed = false;
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === updated.id);
        if (idx >= 0) {
          existed = true;
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [updated, ...prev];
      });
      setActiveProjectIdState(updated.id);
      if (logLabel) {
        addActivity({
          type: existed ? 'edited' : 'created',
          title: logLabel,
          detail: updated.name || 'Untitled Project',
        });
      }
      return updated;
    },
    [addActivity, remoteUserId, workspaceLoading, workspaceUserId]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) return;
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setActiveProjectIdState((prev) => (prev === projectId ? '' : prev));
    },
    [remoteUserId, workspaceLoading, workspaceUserId]
  );

  const reportDocumentError = useCallback((title: string, error: unknown) => {
    pushToast({ type: 'error', title, description: errorMessage(error) });
  }, [pushToast]);

  const saveDocumentLocally = useCallback((doc: SRSDocument) => {
    if (!remoteUserId || currentUserIdRef.current !== remoteUserId) return;
    const ownerId = remoteUserId;
    const next = [doc, ...localDocumentsRef.current.filter((item) => item.id !== doc.id)];
    localDocumentsRef.current = next;
    saveDocuments(ownerId, next);
    setLocalDocuments(next);
    setDocuments((prev) => [doc, ...prev.filter((item) => item.id !== doc.id)]);
  }, [remoteUserId]);

  const removeLocalDocument = useCallback((id: string) => {
    if (!remoteUserId || currentUserIdRef.current !== remoteUserId) return;
    const ownerId = remoteUserId;
    const next = localDocumentsRef.current.filter((item) => item.id !== id);
    localDocumentsRef.current = next;
    saveDocuments(ownerId, next);
    setLocalDocuments(next);
    setDocuments((prev) => prev.filter((item) => item.id !== id));
  }, [remoteUserId]);

  const importLegacyWorkspace = useCallback(() => {
    if (!remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) return;
    const accepted = window.confirm(
      'These older browser records have no account owner. Import them only if they belong to you. The original browser copies will be kept as a recovery copy.'
    );
    if (!accepted) return;
    try {
      const migrated = claimLegacyWorkspace(remoteUserId);
      localDocumentsRef.current = migrated.documents;
      setProjects(migrated.projects);
      setLocalDocuments(migrated.documents);
      setDocuments((prev) => {
        const merged = new Map(migrated.documents.map((doc) => [doc.id, doc]));
        for (const doc of prev) merged.set(doc.id, doc);
        return [...merged.values()];
      });
      setActivities(migrated.activities);
      setSettings(migrated.settings);
      setActiveProjectIdState(migrated.projects.some((project) => project.id === migrated.activeProjectId)
        ? migrated.activeProjectId
        : migrated.projects[0]?.id || '');
      setLegacyWorkspaceAvailable(false);
      pushToast({ type: 'success', title: 'Browser workspace imported', description: 'The old records were copied into this account. Original browser data was retained.' });
    } catch (error) {
      pushToast({ type: 'error', title: 'Could not import browser workspace', description: errorMessage(error) });
    }
  }, [pushToast, remoteUserId, workspaceLoading, workspaceUserId]);

  const pendingLocalDocuments = localDocuments.filter((local) => !remoteDocumentIdsRef.current.has(local.id));
  const importLocalDocuments = useCallback(async () => {
    if (importingRef.current || documentsLoading || documentsError) return;
    if (!remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) {
      pushToast({ type: 'warning', title: 'Sign in to sync documents' });
      return;
    }
    const pending = localDocuments.filter((local) => !remoteDocumentIdsRef.current.has(local.id));
    if (!pending.length) return;
    importingRef.current = true;
    setImportingDocuments(true);
    let imported = 0;
    try {
      for (const doc of pending) {
        await queueDocumentWrite(() => createSrsDocument(doc, remoteUserId));
        if (currentUserIdRef.current !== remoteUserId) return;
        remoteDocumentIdsRef.current.add(doc.id);
        setDocuments((prev) => [doc, ...prev.filter((item) => item.id !== doc.id)]);
        imported += 1;
      }
      pushToast({ type: 'success', title: 'Documents imported', description: `${imported} document(s) saved to Supabase.` });
    } catch (error) {
      reportDocumentError(`Import stopped after ${imported} document(s)`, error);
    } finally {
      importingRef.current = false;
      setImportingDocuments(false);
    }
  }, [documentsError, documentsLoading, localDocuments, pushToast, remoteUserId, reportDocumentError, workspaceLoading, workspaceUserId]);

  const fetchDocument = useCallback(async (id: string): Promise<SRSDocument | null> => {
    await documentWrites;
    if (!remoteUserId || currentUserIdRef.current !== remoteUserId) return null;
    const local = () => localDocumentsRef.current.find((item) => item.id === id) ?? null;
    try {
      const doc = await fetchSrsDocument(id, remoteUserId);
      if (currentUserIdRef.current !== remoteUserId) return null;
      if (doc) {
        remoteDocumentIdsRef.current.add(doc.id);
        saveDocumentLocally(doc);
      }
      // Supabase can return no row without an error when RLS hides the document.
      // Generated documents saved in browser storage must still open in that case.
      return doc ?? local();
    } catch (error) {
      const localDocument = local();
      if (localDocument) return localDocument;
      throw error;
    }
  }, [remoteUserId, saveDocumentLocally]);

  const generateDocumentFromProject = useCallback(
    async (project: ProjectData): Promise<SRSDocument | null> => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId) {
        reportDocumentError('Sign in required', new Error('Sign in to save projects and documents.'));
        return null;
      }
      if (generatingRef.current) return null;
      generatingRef.current = true;
      setDocumentGenerating(true);
      try {
        upsertProject(project);
        const doc = generateSRSDocument(project, {
          includeToc: settings.includeToc,
          includeMissingNotes: settings.includeMissingNotes,
        });
        let savedLocally = false;
        let remoteSaveError: unknown;
        try {
          if (currentUserIdRef.current !== remoteUserId) return null;
          await queueDocumentWrite(() => createSrsDocument(doc, remoteUserId));
        } catch (error) {
          savedLocally = true;
          remoteSaveError = error;
        }
        if (!savedLocally) remoteDocumentIdsRef.current.add(doc.id);
        // Keep a browser backup even after a successful insert: RLS may allow
        // writes while a later list query returns no visible rows.
        saveDocumentLocally(doc);
        addActivity({
          type: 'generated',
          documentId: doc.id,
          title: `Generated ${doc.projectName} SRS`,
          detail: `${doc.sections.length} sections · ${doc.completenessScore}% complete`,
        });
        pushToast({
          type: savedLocally ? 'warning' : 'success',
          title: savedLocally ? 'SRS saved on this device' : 'SRS document generated',
          description: savedLocally
            ? `Supabase rejected the save: ${errorMessage(remoteSaveError)}. The document is stored locally on this device.`
            : `${doc.sections.length} sections ready to review and edit.`,
        });
        return doc;
      } catch (error) {
        reportDocumentError('Could not save generated document', error);
        return null;
      } finally {
        generatingRef.current = false;
        setDocumentGenerating(false);
      }
    },
    [addActivity, pushToast, remoteUserId, reportDocumentError, saveDocumentLocally, settings.includeMissingNotes, settings.includeToc, upsertProject]
  );

  const saveDocument = useCallback(
    async (doc: SRSDocument, logActivity = false): Promise<boolean> => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId) return false;
      const updated = { ...doc, updatedAt: new Date().toISOString() };
      try {
        await queueDocumentWrite(() => updateSrsDocument(updated, remoteUserId));
        if (currentUserIdRef.current !== remoteUserId) return false;
      } catch (error) {
        const alreadyLocal = localDocumentsRef.current.some((item) => item.id === updated.id);
        saveDocumentLocally(updated);
        if (!alreadyLocal) {
          pushToast({
            type: 'warning',
            title: 'Saved in this browser',
            description: `Supabase save failed: ${errorMessage(error)}`,
          });
        }
        if (logActivity) {
          addActivity({
            type: 'edited',
            documentId: updated.id,
            title: `Updated ${updated.projectName} SRS`,
            detail: `Version ${updated.version} · ${updated.status}`,
          });
        }
        return true;
      }
      remoteDocumentIdsRef.current.add(updated.id);
      saveDocumentLocally(updated);
      if (logActivity) {
        addActivity({
          type: 'edited',
          documentId: updated.id,
          title: `Updated ${updated.projectName} SRS`,
          detail: `Version ${updated.version} · ${updated.status}`,
        });
      }
      return true;
    },
    [addActivity, pushToast, remoteUserId, reportDocumentError, saveDocumentLocally]
  );

  const updateDocumentStatus = useCallback(
    async (docId: string, status: DocumentStatus) => {
      const doc = documents.find((item) => item.id === docId);
      if (doc && await saveDocument({ ...doc, status }, true)) {
        pushToast({ type: 'success', title: `Status updated to ${status}` });
      }
    },
    [documents, pushToast, saveDocument]
  );

  const duplicateDocument = useCallback(
    async (docId: string): Promise<SRSDocument | null> => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId) return null;
      const source = documents.find((d) => d.id === docId);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: SRSDocument = {
        ...source,
        id: makeId('doc'),
        projectName: `${source.projectName} (Copy)`,
        title: `${source.projectName} (Copy) — Software Requirement Specification`,
        status: 'Draft',
        createdAt: now,
        updatedAt: now,
        sections: source.sections.map((s) => ({
          ...s,
          id: makeId('sec'),
          tables: s.tables.map((t) => ({ ...t, id: makeId('tbl') })),
        })),
      };
      try {
        await queueDocumentWrite(() => createSrsDocument(copy, remoteUserId));
        if (currentUserIdRef.current !== remoteUserId) return null;
        remoteDocumentIdsRef.current.add(copy.id);
      } catch (error) {
        pushToast({
          type: 'warning',
          title: 'Copy saved in this browser',
          description: `Supabase save failed: ${errorMessage(error)}`,
        });
      }
      saveDocumentLocally(copy);
      addActivity({
        type: 'duplicated',
        documentId: copy.id,
        title: `Duplicated ${source.projectName}`,
        detail: 'Saved as a new draft copy',
      });
      pushToast({ type: 'success', title: 'Document duplicated' });
      return copy;
    },
    [addActivity, documents, pushToast, remoteUserId, reportDocumentError, saveDocumentLocally]
  );

  const deleteDocument = useCallback(
    async (docId: string): Promise<boolean> => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId) return false;
      const target = documents.find((d) => d.id === docId);
      try {
        await queueDocumentWrite(() => deleteSrsDocument(docId, remoteUserId));
        if (currentUserIdRef.current !== remoteUserId) return false;
      } catch (error) {
        if (!localDocumentsRef.current.some((item) => item.id === docId)) {
          reportDocumentError('Could not delete document', error);
          return false;
        }
        removeLocalDocument(docId);
        pushToast({
          type: 'warning',
          title: 'Removed this browser copy',
          description: `Supabase could not delete the remote document: ${errorMessage(error)}`,
        });
        return true;
      }
      remoteDocumentIdsRef.current.delete(docId);
      removeLocalDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      if (target) {
        addActivity({
          type: 'deleted',
          title: `Deleted ${target.projectName} SRS`,
          detail: 'Removed from workspace',
        });
      }
      pushToast({ type: 'info', title: 'Document deleted' });
      return true;
    },
    [addActivity, documents, pushToast, remoteUserId, removeLocalDocument, reportDocumentError]
  );

  const recordExport = useCallback(
    (doc: SRSDocument, format: 'pdf' | 'docx') => {
      if (!remoteUserId || currentUserIdRef.current !== remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) return;
      addActivity({
        type: 'exported',
        documentId: doc.id,
        title: `Exported ${doc.projectName} (${format.toUpperCase()})`,
        detail: `Version ${doc.version}`,
      });
      if (settings.notifyOnExport) {
        pushToast({
          type: 'success',
          title: `${format.toUpperCase()} downloaded`,
          description: `${doc.projectName} v${doc.version}`,
        });
      }
    },
    [addActivity, pushToast, remoteUserId, settings.notifyOnExport, workspaceLoading, workspaceUserId]
  );

  const resetWorkspace = useCallback(() => {
    if (!remoteUserId || workspaceUserId !== remoteUserId || workspaceLoading) return;
    clearUserWorkspace(remoteUserId);
    localDocumentsRef.current = [];
    remoteDocumentIdsRef.current.clear();
    setLocalDocuments([]);
    setProjects([]);
    setActivities([]);
    setActiveProjectIdState('');
    pushToast({ type: 'info', title: 'Local workspace data cleared' });
  }, [pushToast, remoteUserId, workspaceLoading, workspaceUserId]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        workspaceLoading,
        projects,
        documents,
        documentsLoading,
        documentsError,
        documentGenerating,
        pendingLocalDocuments: pendingLocalDocuments.length,
        legacyWorkspaceAvailable,
        importLegacyWorkspace,
        importingDocuments,
        importLocalDocuments,
        reloadDocuments,
        fetchDocument,
        activities,
        settings,
        activeProjectId,
        activeProject,
        serverAIConfigured,
        toasts,
        signInWithPassword,
        loginWithGoogle,
        signUp,
        logout,
        sendPasswordReset,
        completePasswordReset,
        updateProfile,
        setTheme,
        updateSettings,
        setActiveProjectId,
        upsertProject,
        createBlankProject,
        deleteProject,
        generateDocumentFromProject,
        saveDocument,
        updateDocumentStatus,
        duplicateDocument,
        deleteDocument,
        recordExport,
        resetWorkspace,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
