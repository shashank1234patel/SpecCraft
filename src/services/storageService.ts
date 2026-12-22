import type {
  ActivityItem,
  ProjectData,
  SRSDocument,
  UserSettings,
} from '../types/srs';

const LEGACY_KEYS = {
  user: 'speccraft_user_v1',
  projects: 'speccraft_projects_v1',
  documents: 'speccraft_documents_v1',
  activities: 'speccraft_activities_v1',
  settings: 'speccraft_settings_v1',
  activeProjectId: 'speccraft_active_project_v1',
  seeded: 'speccraft_seeded_v1',
  cleanV2: 'speccraft_clean_state_v2',
};

const LEGACY_CLAIM_KEY = 'speccraft_legacy_workspace_claimed_by_v1';
const USER_KEY_PREFIX = 'speccraft_user_workspace_v2';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  defaultExportFormat: 'pdf',
  includeCoverPage: true,
  includeToc: true,
  includeMissingNotes: true,
  autoSaveEnabled: true,
  notifyOnExport: true,
  notifyOnValidationWarning: true,
  aiMode: 'live',
};

export interface WorkspaceSnapshot {
  projects: ProjectData[];
  documents: SRSDocument[];
  activities: ActivityItem[];
  settings: UserSettings;
  activeProjectId: string;
}

function userKey(userId: string, key: string): string {
  return `${USER_KEY_PREFIX}:${encodeURIComponent(userId)}:${key}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function readArray<T>(key: string): T[] {
  const value = readJson<unknown>(key, []);
  return Array.isArray(value) ? value as T[] : [];
}

function hasKey(key: string): boolean {
  return window.localStorage.getItem(key) !== null;
}

function mergeById<T extends { id: string }>(existing: T[], legacy: T[]): T[] {
  const merged = new Map<string, T>();
  for (const item of legacy) merged.set(item.id, item);
  for (const item of existing) merged.set(item.id, item);
  return [...merged.values()];
}

export function loadProjects(userId: string): ProjectData[] {
  return readArray<ProjectData>(userKey(userId, 'projects'));
}

export function saveProjects(userId: string, projects: ProjectData[]): void {
  writeJson(userKey(userId, 'projects'), projects);
}

export function loadDocuments(userId: string): SRSDocument[] {
  return readArray<SRSDocument>(userKey(userId, 'documents'));
}

export function saveDocuments(userId: string, documents: SRSDocument[]): void {
  writeJson(userKey(userId, 'documents'), documents);
}

export function loadActivities(userId: string): ActivityItem[] {
  return readArray<ActivityItem>(userKey(userId, 'activities'));
}

export function saveActivities(userId: string, activities: ActivityItem[]): void {
  writeJson(userKey(userId, 'activities'), activities.slice(0, 40));
}

export function loadSettings(userId: string): UserSettings {
  const stored = readJson<Partial<UserSettings>>(userKey(userId, 'settings'), {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(userId: string, settings: UserSettings): void {
  writeJson(userKey(userId, 'settings'), settings);
}

export function loadActiveProjectId(userId: string): string {
  return readJson<string>(userKey(userId, 'activeProjectId'), '');
}

export function saveActiveProjectId(userId: string, id: string): void {
  writeJson(userKey(userId, 'activeProjectId'), id);
}

export function hasUnclaimedLegacyWorkspace(): boolean {
  if (typeof window === 'undefined' || hasKey(LEGACY_CLAIM_KEY)) return false;
  return [LEGACY_KEYS.projects, LEGACY_KEYS.documents, LEGACY_KEYS.activities, LEGACY_KEYS.settings, LEGACY_KEYS.activeProjectId]
    .some(hasKey);
}

/**
 * Copy old, ownerless browser data into the explicitly confirmed user's private
 * namespace. Legacy keys are deliberately retained as a recovery copy.
 */
export function claimLegacyWorkspace(userId: string): WorkspaceSnapshot {
  if (typeof window === 'undefined') throw new Error('Browser storage is unavailable.');
  const claimedBy = window.localStorage.getItem(LEGACY_CLAIM_KEY);
  if (claimedBy && claimedBy !== userId) {
    throw new Error('These legacy browser records were already claimed by another account.');
  }

  const existingProjects = loadProjects(userId);
  const existingDocuments = loadDocuments(userId);
  const existingActivities = loadActivities(userId);
  const legacyProjects = readArray<ProjectData>(LEGACY_KEYS.projects);
  const legacyDocuments = readArray<SRSDocument>(LEGACY_KEYS.documents);
  const legacyActivities = readArray<ActivityItem>(LEGACY_KEYS.activities);

  const projects = mergeById(existingProjects, legacyProjects);
  const documents = mergeById(existingDocuments, legacyDocuments);
  const activities = mergeById(existingActivities, legacyActivities).slice(0, 40);
  const settingsKey = userKey(userId, 'settings');
  const activeProjectKey = userKey(userId, 'activeProjectId');
  const settings = hasKey(settingsKey)
    ? loadSettings(userId)
    : { ...DEFAULT_SETTINGS, ...readJson<Partial<UserSettings>>(LEGACY_KEYS.settings, {}) };
  const activeProjectId = hasKey(activeProjectKey)
    ? loadActiveProjectId(userId)
    : readJson<string>(LEGACY_KEYS.activeProjectId, '');

  saveProjects(userId, projects);
  saveDocuments(userId, documents);
  saveActivities(userId, activities);
  saveSettings(userId, settings);
  saveActiveProjectId(userId, activeProjectId);
  window.localStorage.setItem(LEGACY_CLAIM_KEY, userId);

  return { projects, documents, activities, settings, activeProjectId };
}

export function clearUserWorkspace(userId: string): void {
  for (const key of ['projects', 'documents', 'activities', 'settings', 'activeProjectId']) {
    window.localStorage.removeItem(userKey(userId, key));
  }
}
