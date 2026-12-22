import type { ActivityItem, ProjectData, SRSDocument } from '../types/srs';

export function createInitialDemoState(): {
  projects: ProjectData[];
  documents: SRSDocument[];
  activities: ActivityItem[];
} {
  return {
    projects: [],
    documents: [],
    activities: [],
  };
}
