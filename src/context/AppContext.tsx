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
import { DEMO_USER } from '../data/demoData';
import {
  clearAllDemoData,
  ensureInitialSeed,
  loadActiveProjectId,
  loadActivities,
  loadDocuments,
  loadProjects,
  loadSettings,
  loadUser,
  saveActiveProjectId,
  saveActivities,
  saveDocuments,
  saveProjects,
  saveSettings,
  saveUser,
} from '../services/storageService';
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
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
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
  projects: ProjectData[];
  documents: SRSDocument[];
  documentsLoading: boolean;
  documentsError: string | null;
  documentGenerating: boolean;
  pendingLocalDocuments: number;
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
  loginDemo: (payload?: { name?: string; email?: string; organization?: string; role?: string; password?: string }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  signupDemo: (payload: { name: string; email: string; organization?: string; role?: string; password?: string }) => Promise<boolean>;
  logoutDemo: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (password: string) => Promise<void>;
  updateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => void;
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
  resetDemoWorkspace: () => void;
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

function userProfileFromSupabase(authUser: SupabaseUser, current?: UserProfile | null): UserProfile {
  const metadata = authUser.user_metadata ?? {};
  return {
    id: authUser.id,
    name: String(metadata.full_name || current?.name || authUser.email?.split('@')[0] || 'SpecCraft User'),
    email: authUser.email || current?.email || '',
    role: String(metadata.role || current?.role || 'Product Builder'),
    organization: String(metadata.organization || current?.organization || 'Independent Team'),
    isDemo: false,
    createdAt: authUser.created_at,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  ensureInitialSeed();

  const [user, setUser] = useState<UserProfile | null>(() => loadUser());
  const [authLoading, setAuthLoading] = useState(() => isSupabaseConfigured());
  const [projects, setProjects] = useState<ProjectData[]>(() => loadProjects());
  const [documents, setDocuments] = useState<SRSDocument[]>([]);
  const [localDocuments, setLocalDocuments] = useState<SRSDocument[]>(() => loadDocuments());
  const localDocumentsRef = useRef(localDocuments);
  const remoteDocumentIdsRef = useRef(new Set<string>());
  const [importingDocuments, setImportingDocuments] = useState(false);
  const importingRef = useRef(false);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [documentGenerating, setDocumentGenerating] = useState(false);
  const generatingRef = useRef(false);
  const [documentLoadVersion, setDocumentLoadVersion] = useState(0);
  const [activities, setActivities] = useState<ActivityItem[]>(() => loadActivities());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [activeProjectId, setActiveProjectIdState] = useState<string>(() => {
    const stored = loadActiveProjectId();
    const list = loadProjects();
    if (stored && list.some((p) => p.id === stored)) return stored;
    return list[0]?.id || '';
  });
  const [serverAIConfigured, setServerAIConfigured] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const remoteUserId = user && !user.isDemo && isSupabaseConfigured() ? user.id : null;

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

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    const supabase = getSupabaseClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ? userProfileFromSupabase(session.user, loadUser()) : null;
      setUser(nextUser);
      saveUser(nextUser);
      setAuthLoading(false);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (!active) return;
      const nextUser = data.session?.user ? userProfileFromSupabase(data.session.user, loadUser()) : null;
      setUser(nextUser);
      saveUser(nextUser);
    }).catch((error: unknown) => {
      if (!active) return;
      setUser(null);
      saveUser(null);
      pushToast({ type: 'error', title: 'Could not restore Supabase session', description: errorMessage(error) });
    }).finally(() => {
      if (active) setAuthLoading(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pushToast]);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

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
    saveProjects(projects);
  }, [projects]);

  const reloadDocuments = useCallback(() => setDocumentLoadVersion((version) => version + 1), []);
  useEffect(() => {
    let cancelled = false;
    if (authLoading) {
      setDocumentsLoading(true);
      return;
    }
    if (!remoteUserId) {
      remoteDocumentIdsRef.current.clear();
      setDocuments(localDocumentsRef.current);
      setDocumentsLoading(false);
      setDocumentsError(null);
      return;
    }
    setDocumentsLoading(true);
    setDocumentsError(null);
    documentWrites.then(() => fetchSrsDocuments(remoteUserId)).then((saved) => {
      if (!cancelled) {
        remoteDocumentIdsRef.current = new Set(saved.map((doc) => doc.id));
        const localOnly = localDocumentsRef.current.filter((doc) => !remoteDocumentIdsRef.current.has(doc.id));
        setDocuments([...saved, ...localOnly]);
      }
    }).catch((error: unknown) => {
      if (!cancelled) {
        // Demo sign-in is browser-local, so use browser storage when Supabase RLS
        // does not allow this anonymous client to read the document table.
        remoteDocumentIdsRef.current.clear();
        setDocuments(localDocumentsRef.current);
        setDocumentsError(null);
      }
    }).finally(() => {
      if (!cancelled) setDocumentsLoading(false);
    });
    return () => { cancelled = true; };
  }, [authLoading, documentLoadVersion, remoteUserId]);

  useEffect(() => {
    saveActivities(activities);
  }, [activities]);

  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  const addActivity = useCallback((item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    setActivities((prev) => [
      { ...item, id: makeId('act'), timestamp: new Date().toISOString() },
      ...prev.slice(0, 39),
    ]);
  }, []);

  const loginDemo = useCallback(
    async (payload?: { name?: string; email?: string; organization?: string; role?: string; password?: string }) => {
      if (isSupabaseConfigured()) {
        const { data, error } = await getSupabaseClient().auth.signInWithPassword({
          email: payload?.email?.trim() || '',
          password: payload?.password || '',
        });
        if (error) throw error;
        const nextUser = userProfileFromSupabase(data.user, loadUser());
        setUser(nextUser);
        saveUser(nextUser);
        pushToast({ type: 'success', title: `Signed in as ${nextUser.name}` });
        return;
      }
      const nextUser: UserProfile = {
        ...DEMO_USER,
        name: payload?.name?.trim() || DEMO_USER.name,
        email: payload?.email?.trim() || DEMO_USER.email,
        organization: payload?.organization?.trim() || DEMO_USER.organization,
        role: payload?.role?.trim() || DEMO_USER.role,
        isDemo: true,
      };
      setUser(nextUser);
      saveUser(nextUser);
      pushToast({ type: 'success', title: `Signed in as ${nextUser.name}`, description: 'Demo local session active.' });
    },
    [pushToast]
  );

  const signupDemo = useCallback(
    async (payload: { name: string; email: string; organization?: string; role?: string; password?: string }) => {
      if (isSupabaseConfigured()) {
        const { data, error } = await getSupabaseClient().auth.signUp({
          email: payload.email.trim(),
          password: payload.password || '',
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
            description: 'Open the confirmation email, then sign in to save SRS documents to your account.',
          });
          return false;
        }
        const nextUser = userProfileFromSupabase(data.user);
        setUser(nextUser);
        saveUser(nextUser);
        pushToast({ type: 'success', title: 'Account created', description: 'Your SRS documents will be saved to your account.' });
        return true;
      }
      const nextUser: UserProfile = {
        id: makeId('usr'),
        name: payload.name.trim(),
        email: payload.email.trim(),
        organization: payload.organization?.trim() || 'Independent Team',
        role: payload.role?.trim() || 'Product Builder',
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      setUser(nextUser);
      saveUser(nextUser);
      pushToast({
        type: 'success',
        title: 'Demo account created',
        description: 'Your projects are saved locally in this browser.',
      });
      return true;
    },
    [pushToast]
  );

  const loginWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      throw new Error('Google sign-in needs the Supabase URL and publishable key to be configured.');
    }
    const { error } = await getSupabaseClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  }, []);

  const logoutDemo = useCallback(async () => {
    if (isSupabaseConfigured() && user && !user.isDemo) {
      const { error } = await getSupabaseClient().auth.signOut();
      if (error) pushToast({ type: 'error', title: 'Could not sign out', description: error.message });
    }
    setUser(null);
    saveUser(null);
    pushToast({ type: 'info', title: 'Signed out', description: 'Your saved documents remain available.' });
  }, [pushToast, user]);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!isSupabaseConfigured()) return;
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const completePasswordReset = useCallback(async (password: string) => {
    if (!isSupabaseConfigured()) throw new Error('Password reset is unavailable in demo mode.');
    const { error } = await getSupabaseClient().auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const updateProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => {
      setUser((prev) => {
        const base = prev || DEMO_USER;
        const updated = { ...base, ...updates };
        saveUser(updated);
        if (isSupabaseConfigured() && !updated.isDemo) {
          void getSupabaseClient().auth.updateUser({
            email: updates.email,
            data: { full_name: updated.name, role: updated.role, organization: updated.organization },
          }).then(({ error }) => {
            if (error) pushToast({ type: 'error', title: 'Could not sync profile', description: error.message });
          });
        }
        return updated;
      });
      pushToast({ type: 'success', title: 'Profile updated' });
    },
    [pushToast]
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const setActiveProjectId = useCallback((id: string) => {
    setActiveProjectIdState(id);
  }, []);

  const createBlankProject = useCallback(
    (overrides?: Partial<ProjectData>): ProjectData => {
      const now = new Date().toISOString();
      return {
        id: makeId('proj'),
        name: '',
        description: '',
        type: 'Web Application',
        category: 'SaaS / Productivity',
        owner: user?.name || DEMO_USER.name,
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
    [addActivity]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setActiveProjectIdState((prev) => (prev === projectId ? '' : prev));
    },
    []
  );

  const reportDocumentError = useCallback((title: string, error: unknown) => {
    pushToast({ type: 'error', title, description: errorMessage(error) });
  }, [pushToast]);

  const saveDocumentLocally = useCallback((doc: SRSDocument) => {
    const next = [doc, ...localDocumentsRef.current.filter((item) => item.id !== doc.id)];
    localDocumentsRef.current = next;
    saveDocuments(next);
    setLocalDocuments(next);
    setDocuments((prev) => [doc, ...prev.filter((item) => item.id !== doc.id)]);
  }, []);

  const removeLocalDocument = useCallback((id: string) => {
    const next = localDocumentsRef.current.filter((item) => item.id !== id);
    localDocumentsRef.current = next;
    saveDocuments(next);
    setLocalDocuments(next);
    setDocuments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pendingLocalDocuments = localDocuments.filter((local) => !remoteDocumentIdsRef.current.has(local.id));
  const importLocalDocuments = useCallback(async () => {
    if (importingRef.current || documentsLoading || documentsError) return;
    if (!remoteUserId) {
      pushToast({ type: 'warning', title: 'Sign in to Supabase to sync documents' });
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
  }, [documentsError, documentsLoading, localDocuments, pushToast, remoteUserId, reportDocumentError]);

  const fetchDocument = useCallback(async (id: string): Promise<SRSDocument | null> => {
    await documentWrites;
    const local = () => localDocumentsRef.current.find((item) => item.id === id) ?? null;
    if (!remoteUserId) return local();
    try {
      const doc = await fetchSrsDocument(id, remoteUserId);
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
          if (!remoteUserId) throw new Error('Sign in with a Supabase account to sync this document.');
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
      const updated = { ...doc, updatedAt: new Date().toISOString() };
      if (!remoteUserId) {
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
      }
      try {
        await queueDocumentWrite(() => updateSrsDocument(updated, remoteUserId));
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
        if (!remoteUserId) throw new Error('Sign in with a Supabase account to sync documents.');
        await queueDocumentWrite(() => createSrsDocument(copy, remoteUserId));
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
      const target = documents.find((d) => d.id === docId);
      if (!remoteUserId) {
        removeLocalDocument(docId);
        pushToast({ type: 'info', title: 'Document deleted from this browser' });
        return true;
      }
      try {
        await queueDocumentWrite(() => deleteSrsDocument(docId, remoteUserId));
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
    [addActivity, pushToast, settings.notifyOnExport]
  );

  const resetDemoWorkspace = useCallback(() => {
    clearAllDemoData();
    localDocumentsRef.current = [];
    remoteDocumentIdsRef.current.clear();
    setLocalDocuments([]);
    setProjects([]);
    setActivities([]);
    setActiveProjectIdState('');
    pushToast({ type: 'info', title: 'Local workspace data cleared' });
  }, [pushToast]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        projects,
        documents,
        documentsLoading,
        documentsError,
        documentGenerating,
        pendingLocalDocuments: pendingLocalDocuments.length,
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
        loginDemo,
        loginWithGoogle,
        signupDemo,
        logoutDemo,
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
        resetDemoWorkspace,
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
