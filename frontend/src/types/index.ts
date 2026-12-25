// frontend/src/types/index.ts

export type EducationLevel = 'ALL' | 'SMA' | 'SMK' | 'KULIAH';

export type TrustStatus = 'VERIFIED' | 'PENDING_REVIEW' | 'FLAGGED_FISHY';

export type ReminderType = 'OPPORTUNITY' | 'ASSIGNMENT' | 'OTHER';

export type OpportunityCategory = 
  | 'MAGANG' 
  | 'BEASISWA' 
  | 'LOMBA' 
  | 'KOMPETISI' 
  | 'MBKM';

export type ApplicationStatus = 'saved' | 'preparing' | 'applied' | 'interview' | 'accepted' | 'rejected';

export interface UserProfile {
  major: string;
  semester: number;
  interests: string[];
}

export interface UserApplication {
  opportunityId: string;
  status: ApplicationStatus;
  updatedAt: string;
  notes?: string;
}

export interface Opportunity {
  id: string;
  slug: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  isOfficial?: boolean;
  isVerified: boolean;
  isBookmarked: boolean;
  reward?: string;
  stipendOrPrize?: string;
  description: string;
  location: string;
  requirements: string[];
  majors: string[];
  deadline: string;
  link: string;
  sourceUrl: string;
  viewsCount: number;
  createdAt: string;
  matchScore?: number;
}

export interface AppNotification {
  id: string;
  type: 'DEADLINE' | 'DEADLINE_REMINDER' | 'NEW' | 'UPDATE' | 'REMINDER' | 'INFO';
  isRead: boolean;
  title: string;
  message: string;
  opportunityId?: string | null;
  linkUrl?: string | null;
  timestamp: string;
}

export interface DeadlineReminder {
  id: string;
  userId: string;
  title: string;
  type: ReminderType;
  courseName?: string | null;
  dueAt: string;
  remindBeforeHours: number;
  notes?: string | null;
  isCompleted: boolean;
  isNotified: boolean;
  opportunityId?: string | null;
  opportunity?: {
    id: string;
    title: string;
    slug: string;
    organizer?: string;
    deadline?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderSummary {
  total: number;
  active: number;
  overdue: number;
  dueWithin24h: number;
  completed: number;
}

export interface FilterState {
  q: string;
  category: string;
  major: string;
  sort: string;
  isVerifiedOnly: boolean;
  onlyBookmarked: boolean;
}

export type Theme = 'light' | 'dark';

export interface TeamPost {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  leaderName: string;
  leaderMajor: string;
  neededRoles: string[];
  description: string;
  contactChannel: 'whatsapp' | 'telegram' | 'linkedin';
  contactValue: string;
  createdAt: string;
}