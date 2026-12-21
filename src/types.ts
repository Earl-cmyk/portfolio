export type PublicPage = 'overview' | 'expertise' | 'creative' | 'services' | 'calendar' | 'about' | 'settings';

export type CreativeCategory = 'content' | 'literary' | 'research' | 'design';
export type ExpertiseCategory = 'software' | 'it_ops' | 'electronics' | 'admin';
export type CalendarStatus = 'available' | 'busy' | 'scheduled' | 'deadline' | 'consultation';
export type InquiryType = 'hire' | 'commission' | 'component';
export type AdminTab =
  | 'dashboard'
  | 'profile'
  | 'projects'
  | 'creative'
  | 'expertise'
  | 'services'
  | 'components'
  | 'calendar'
  | 'inquiries'
  | 'references'
  | 'monthly'
  | 'files';

export interface SocialLinkItem {
  label: string;
  platform: string;
  url: string;
}

export interface MonthlyChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ProfileSettings {
  id: number;
  brandName: string;
  fullName: string;
  headline: string;
  subheadline: string;
  statusText: string;
  availabilityLabel: string;
  availabilityState: string;
  roles: string[];
  bio: string;
  educationInstitution: string;
  educationProgram: string;
  educationNote: string;
  technicalBackground: string;
  ojtOrganization: string;
  ojtRole: string;
  ojtSummary: string;
  ojtMediaUrl: string;
  avatarUrl: string;
  email: string;
  phonePublic: string;
  socialLinks: SocialLinkItem[];
  updatedAt: string;
}

export interface ProjectItem {
  id: number;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  technologies: string[];
  imageUrl: string;
  liveUrl: string;
  repoUrl: string;
  devStatus: string;
  roleNotes: string;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExpertiseItem {
  id: number;
  category: ExpertiseCategory;
  title: string;
  description: string;
  levelLabel: string;
  evidenceText: string;
  relatedProjectId: number | null;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreativeWorkItem {
  id: number;
  category: CreativeCategory;
  title: string;
  description: string;
  thumbnailUrl: string;
  externalUrl: string;
  fileUrl: string;
  fileName: string;
  workDate: string;
  publicationStatus: string;
  audienceNote: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  category: string;
  description: string;
  startingPrice: string;
  availability: string;
  requirements: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ComponentCatalogItem {
  id: number;
  name: string;
  category: string;
  specification: string;
  unitPrice: string | null;
  currency: string;
  stockStatus: string;
  stockQty: number | null;
  notes: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEventItem {
  id: number;
  title: string;
  eventDate: string;
  endDate: string;
  status: CalendarStatus;
  publicSummary: string;
  privateNotes?: string;
  isPublic: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface InquiryItem {
  id: number;
  referenceCode: string;
  inquiryType: InquiryType;
  clientName: string;
  clientEmail: string;
  serviceCategory: string;
  projectDescription: string;
  budgetRange: string;
  desiredDeadline: string;
  referenceLinks: string;
  status: 'new' | 'reviewed' | 'replied' | 'archived';
  createdAt: string;
}

export interface ReferenceItem {
  id: number;
  name: string;
  designation: string;
  organization: string;
  contactDetails: string;
  contactPermitted: boolean;
  relationshipContext: string;
  letterUrl: string;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedFileItem {
  id: number;
  storedName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  publicUrl: string;
  createdAt: string;
}

export interface MonthlyReviewItem {
  id: number;
  reviewMonth: string;
  checklist: MonthlyChecklistItem[];
  notes: string;
  completedAt: string | null;
  updatedAt: string;
}

export interface PublicPortfolioPayload {
  profile: ProfileSettings;
  projects: ProjectItem[];
  expertise: ExpertiseItem[];
  creativeWorks: CreativeWorkItem[];
  services: ServiceItem[];
  components: ComponentCatalogItem[];
  calendarEvents: CalendarEventItem[];
  references: ReferenceItem[];
  recentUpdates: Array<{
    kind: string;
    title: string;
    date: string;
  }>;
}

export interface AdminAuthStatus {
  pinConfigured: boolean;
  envOverrideActive: boolean;
  needsFirstRunClaim: boolean;
  googleEnabled: boolean;
}

export interface AdminDashboardSummary {
  totalPortfolioItems: number;
  totalProjects: number;
  publishedContent: number;
  draftContent: number;
  openInquiries: number;
  latestUpdate: string | null;
  upcomingCalendarCount: number;
}
