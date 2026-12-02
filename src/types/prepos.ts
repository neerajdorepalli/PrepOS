export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';

export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export interface SkillRating {
  name: string;
  rating: SkillLevel;
}

export interface StudentProfile {
  name?: string;
  year: AcademicYear;
  branch: string;
  targetRole: string;
  targetCompanies: string[];
  skills: SkillRating[];
  projectsDone: string[];
  studyHoursPerDay: number;
  isDemoStudent?: boolean;
}

export interface SkillGapItem {
  skill: string;
  reason: string;
  level?: string;
}

export interface PriorityItem {
  rank: number;
  priority: string;
  impact: 'Critical' | 'High' | 'Medium';
  reason: string;
}

export interface SkillGapAnalysis {
  summary: string;
  strengths: SkillGapItem[];
  gaps: SkillGapItem[];
  priorities: PriorityItem[];
}

export interface DailyTask {
  id: string;
  day: number;
  dayLabel: string;
  title: string;
  focusArea: string;
  estimatedHours: number;
  deliverable: string;
  completed: boolean;
}

export interface WeekPlan {
  weekNumber: number;
  theme: string;
  goal: string;
  tasks: DailyTask[];
}

export interface RecommendedProject {
  id: string;
  title: string;
  gapClosed: string;
  whyItMatters: string;
  features: string[];
  techStack: string[];
  readmeOutline: string;
}

export interface CheckInProposal {
  reviewedWeek: number;
  targetWeek: number;
  summary: string;
  changesExplanation: string[];
  proposedTheme: string;
  proposedGoal: string;
  proposedTasks: DailyTask[];
  createdAt: string;
  status: 'pending' | 'accepted' | 'edited';
}

export interface CheckInHistoryItem {
  id: string;
  reviewedWeek: number;
  targetWeek: number;
  doneCount: number;
  missedCount: number;
  studentNote: string;
  changesExplanation: string[];
  actionTaken: 'accepted' | 'edited';
  timestamp: string;
}

export interface CareerPlanState {
  profile: StudentProfile;
  skillGap: SkillGapAnalysis;
  roadmap: WeekPlan[];
  projects: RecommendedProject[];
  currentWeek: number;
  pendingCheckIn: CheckInProposal | null;
  checkInHistory: CheckInHistoryItem[];
  isSampleFallback: boolean;
  generatedAt: string;
}
