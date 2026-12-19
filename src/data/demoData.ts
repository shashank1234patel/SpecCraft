import type { ActivityItem, ProjectData, SRSDocument, UserProfile } from '../types/srs';
import { generateSRSDocument } from '../utils/generateSRS';
import { SRS_TEMPLATES } from './templates';

export const DEMO_USER: UserProfile = {
  id: 'demo-user-01',
  name: 'Alex Morgan',
  email: 'alex.morgan@speccraft.demo',
  role: 'Software Architect',
  organization: 'Northwind Engineering',
  isDemo: true,
  createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
};

export function createInitialDemoState(): {
  projects: ProjectData[];
  documents: SRSDocument[];
  activities: ActivityItem[];
} {
  const college = SRS_TEMPLATES[0].buildProject('Alex Morgan');
  college.id = 'proj-demo-college';
  college.updatedAt = new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString();

  const ecommerce = SRS_TEMPLATES[2].buildProject('Alex Morgan');
  ecommerce.id = 'proj-demo-ecommerce';
  ecommerce.updatedAt = new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString();

  const library = SRS_TEMPLATES[4].buildProject('Alex Morgan');
  library.id = 'proj-demo-library';
  library.updatedAt = new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString();

  const docCollege = generateSRSDocument(college, { existingDocumentId: 'doc-demo-college' });
  docCollege.status = 'Completed';
  docCollege.createdAt = new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString();
  docCollege.updatedAt = college.updatedAt;

  const docEcommerce = generateSRSDocument(ecommerce, { existingDocumentId: 'doc-demo-ecommerce' });
  docEcommerce.status = 'In Progress';
  docEcommerce.createdAt = new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString();
  docEcommerce.updatedAt = ecommerce.updatedAt;

  const docLibrary = generateSRSDocument(library, { existingDocumentId: 'doc-demo-library' });
  docLibrary.status = 'Draft';
  docLibrary.createdAt = new Date(Date.now() - 1000 * 60 * 60 * 75).toISOString();
  docLibrary.updatedAt = library.updatedAt;

  const activities: ActivityItem[] = [
    {
      id: 'act-1',
      type: 'generated',
      documentId: docCollege.id,
      title: 'Generated College Management SRS',
      detail: 'Sample starter document loaded for demo exploration',
      timestamp: college.updatedAt,
    },
    {
      id: 'act-2',
      type: 'edited',
      documentId: docEcommerce.id,
      title: 'Updated E-commerce requirements',
      detail: 'Sample starter project ready for customization',
      timestamp: ecommerce.updatedAt,
    },
    {
      id: 'act-3',
      type: 'created',
      documentId: docLibrary.id,
      title: 'Created Library Management draft',
      detail: 'Sample starter draft saved locally',
      timestamp: library.updatedAt,
    },
  ];

  return {
    projects: [college, ecommerce, library],
    documents: [docCollege, docEcommerce, docLibrary],
    activities,
  };
}
