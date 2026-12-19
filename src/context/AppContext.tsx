import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
import { checkServerAIStatus } from '../services/aiService';
import { makeId, todayIsoDate } from '../utils/formatDate';
import { generateSRSDocument } from '../utils/generateSRS';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface AppContextValue {
  user: UserProfile | null;
  projects: ProjectData[];
  documents: SRSDocument[];
  activities: ActivityItem[];
  settings: UserSettings;
  activeProjectId: string;
  activeProject: ProjectData | null;
  serverAIConfigured: boolean;
  toasts: ToastMessage[];
  loginDemo: (payload?: { name?: string; email?: string; organization?: string; role?: string }) => void;
  signupDemo: (payload: { name: string; email: string; organization?: string; role?: string }) => void;
  logoutDemo: () => void;
  updateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => void;
  setTheme: (theme: ThemeMode) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  setActiveProjectId: (id: string) => void;
  upsertProject: (project: ProjectData, logLabel?: string) => ProjectData;
  createBlankProject: (overrides?: Partial<ProjectData>) => ProjectData;
  deleteProject: (projectId: string) => void;
  generateDocumentFromProject: (project: ProjectData) => SRSDocument;
  saveDocument: (doc: SRSDocument, logActivity?: boolean) => void;
  updateDocumentStatus: (docId: string, status: DocumentStatus) => void;
  duplicateDocument: (docId: string) => SRSDocument | null;
  deleteDocument: (docId: string) => void;
  recordExport: (doc: SRSDocument, format: 'pdf' | 'docx') => void;
  resetDemoWorkspace: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  ensureInitialSeed();

  const [user, setUser] = useState<UserProfile | null>(() => loadUser());
  const [projects, setProjects] = useState<ProjectData[]>(() => loadProjects());
  const [documents, setDocuments] = useState<SRSDocument[]>(() => loadDocuments());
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

  useEffect(() => {
    saveDocuments(documents);
  }, [documents]);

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
    (payload?: { name?: string; email?: string; organization?: string; role?: string }) => {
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
    (payload: { name: string; email: string; organization?: string; role?: string }) => {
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
    },
    [pushToast]
  );

  const logoutDemo = useCallback(() => {
    setUser(null);
    saveUser(null);
    pushToast({ type: 'info', title: 'Signed out', description: 'Your local documents remain saved in this browser.' });
  }, [pushToast]);

  const updateProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => {
      setUser((prev) => {
        const base = prev || DEMO_USER;
        const updated = { ...base, ...updates };
        saveUser(updated);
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

  const generateDocumentFromProject = useCallback(
    (project: ProjectData): SRSDocument => {
      upsertProject(project);
      const doc = generateSRSDocument(project, {
        includeToc: settings.includeToc,
        includeMissingNotes: settings.includeMissingNotes,
      });
      setDocuments((prev) => [doc, ...prev]);
      addActivity({
        type: 'generated',
        documentId: doc.id,
        title: `Generated ${doc.projectName} SRS`,
        detail: `${doc.sections.length} sections · ${doc.completenessScore}% complete`,
      });
      pushToast({
        type: 'success',
        title: 'SRS document generated',
        description: `${doc.sections.length} sections ready to review and edit.`,
      });
      return doc;
    },
    [addActivity, pushToast, settings.includeMissingNotes, settings.includeToc, upsertProject]
  );

  const saveDocument = useCallback(
    (doc: SRSDocument, logActivity = false) => {
      const updated = { ...doc, updatedAt: new Date().toISOString() };
      setDocuments((prev) => {
        const idx = prev.findIndex((d) => d.id === updated.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [updated, ...prev];
      });
      if (logActivity) {
        addActivity({
          type: 'edited',
          documentId: updated.id,
          title: `Updated ${updated.projectName} SRS`,
          detail: `Version ${updated.version} · ${updated.status}`,
        });
      }
    },
    [addActivity]
  );

  const updateDocumentStatus = useCallback(
    (docId: string, status: DocumentStatus) => {
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, status, updatedAt: new Date().toISOString() } : d))
      );
      pushToast({ type: 'success', title: `Status updated to ${status}` });
    },
    [pushToast]
  );

  const duplicateDocument = useCallback(
    (docId: string): SRSDocument | null => {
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
      setDocuments((prev) => [copy, ...prev]);
      addActivity({
        type: 'duplicated',
        documentId: copy.id,
        title: `Duplicated ${source.projectName}`,
        detail: 'Saved as a new draft copy',
      });
      pushToast({ type: 'success', title: 'Document duplicated' });
      return copy;
    },
    [addActivity, documents, pushToast]
  );

  const deleteDocument = useCallback(
    (docId: string) => {
      const target = documents.find((d) => d.id === docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      if (target) {
        addActivity({
          type: 'deleted',
          title: `Deleted ${target.projectName} SRS`,
          detail: 'Removed from local workspace',
        });
      }
      pushToast({ type: 'info', title: 'Document deleted' });
    },
    [addActivity, documents, pushToast]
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
    const nextProjects = loadProjects();
    setProjects(nextProjects);
    setDocuments(loadDocuments());
    setActivities(loadActivities());
    setActiveProjectIdState(nextProjects[0]?.id || '');
    pushToast({ type: 'info', title: 'Workspace reset to starter samples' });
  }, [pushToast]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  return (
    <AppContext.Provider
      value={{
        user,
        projects,
        documents,
        activities,
        settings,
        activeProjectId,
        activeProject,
        serverAIConfigured,
        toasts,
        loginDemo,
        signupDemo,
        logoutDemo,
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
