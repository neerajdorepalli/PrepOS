import type {
  AcademicYear,
  CareerPlanState,
  CheckInHistoryItem,
  CheckInProposal,
  DailyTask,
  PriorityItem,
  RecommendedProject,
  SkillGapAnalysis,
  SkillGapItem,
  SkillLevel,
  SkillRating,
  StudentProfile,
  WeekPlan,
} from '../types/prepos.ts';

export const CAREER_STATE_KEY = 'prepos_career_state_v1';
export const DRAFT_PROFILE_KEY = 'prepos_draft_profile_v1';
export const UI_STATE_KEY = 'prepos_ui_state_v1';

export type PersistedTab = 'skill-gap' | 'roadmap' | 'projects' | 'agent';

export interface PersistedUiState {
  activeTab: PersistedTab;
  selectedWeek: number;
  reviewedWeek: number;
  isEditingProfile: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface RestoredWorkspace {
  careerState: CareerPlanState | null;
  draftProfile: StudentProfile;
  uiState: PersistedUiState;
  hasCorruptedData: boolean;
  corruptedMessage: string | null;
}

const VALID_YEARS: AcademicYear[] = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const VALID_TABS: PersistedTab[] = ['skill-gap', 'roadmap', 'projects', 'agent'];

function getBrowserStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
}

function clampSkillLevel(value: unknown): SkillLevel {
  const num = Number(value);
  if (!Number.isFinite(num)) return 2;
  const rounded = Math.round(num);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

export function createBlankProfile(): StudentProfile {
  return {
    name: '',
    year: '3rd Year',
    branch: 'Computer Science & Engineering',
    targetRole: '',
    targetCompanies: [],
    skills: [
      { name: 'DSA & Problem Solving', rating: 2 },
      { name: 'Programming Language (C++ / Java / JS)', rating: 3 },
      { name: 'Web / Backend Development', rating: 2 },
      { name: 'SQL & Databases', rating: 2 },
      { name: 'System Design (LLD / HLD)', rating: 1 },
      { name: 'CS Fundamentals (OS, DBMS, CN)', rating: 2 },
    ],
    projectsDone: [],
    studyHoursPerDay: 2.5,
    isDemoStudent: false,
  };
}

export function createDefaultUiState(currentWeek = 1): PersistedUiState {
  const week = clampWeekNumber(currentWeek);
  return {
    activeTab: 'skill-gap',
    selectedWeek: week,
    reviewedWeek: Math.min(3, week),
    isEditingProfile: false,
  };
}

function clampWeekNumber(value: unknown, fallback = 1): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const rounded = Math.round(num);
  if (rounded < 1) return 1;
  if (rounded > 4) return 4;
  return rounded;
}

export function normalizeStudentProfile(raw: unknown): StudentProfile | null {
  if (!isPlainObject(raw)) return null;

  // Reject unrelated JSON objects that have no recognizable profile fields
  const recognizableKeys = [
    'name',
    'year',
    'branch',
    'targetRole',
    'targetCompanies',
    'skills',
    'projectsDone',
    'studyHoursPerDay',
    'isDemoStudent',
  ];
  const hasAnyRecognizableKey = recognizableKeys.some((k) => k in raw);
  if (!hasAnyRecognizableKey) return null;

  const blank = createBlankProfile();
  const year = VALID_YEARS.includes(raw.year as AcademicYear)
    ? (raw.year as AcademicYear)
    : blank.year;

  const branch =
    typeof raw.branch === 'string' && raw.branch.trim().length > 0
      ? raw.branch
      : typeof raw.branch === 'string'
        ? ''
        : blank.branch;

  const targetRole = typeof raw.targetRole === 'string' ? raw.targetRole : '';
  const targetCompanies = toStringArray(raw.targetCompanies);
  const projectsDone = toStringArray(raw.projectsDone);

  let skills: SkillRating[] = [];
  if (Array.isArray(raw.skills)) {
    skills = raw.skills
      .filter(isPlainObject)
      .map((s) => ({
        name: typeof s.name === 'string' ? s.name.trim() : '',
        rating: clampSkillLevel(s.rating),
      }))
      .filter((s) => s.name.length > 0);
  }
  if (skills.length === 0) {
    skills = blank.skills.map((s) => ({ ...s }));
  }

  const rawHours = Number(raw.studyHoursPerDay);
  const studyHoursPerDay =
    Number.isFinite(rawHours) && rawHours >= 0.5 && rawHours <= 12 ? rawHours : blank.studyHoursPerDay;

  return {
    name: typeof raw.name === 'string' ? raw.name : '',
    year,
    branch,
    targetRole,
    targetCompanies,
    skills,
    projectsDone,
    studyHoursPerDay,
    isDemoStudent: Boolean(raw.isDemoStudent),
  };
}

function normalizeDailyTask(raw: unknown, weekNumber: number, index: number): DailyTask | null {
  if (!isPlainObject(raw)) return null;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;

  const day =
    typeof raw.day === 'number' && Number.isFinite(raw.day) && raw.day >= 1
      ? Math.round(raw.day)
      : index + 1;
  const hrs = Number(raw.estimatedHours);

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim()
        : `w${weekNumber}-d${index + 1}`,
    day,
    dayLabel:
      typeof raw.dayLabel === 'string' && raw.dayLabel.trim().length > 0
        ? raw.dayLabel.trim()
        : `Day ${day}`,
    title,
    focusArea:
      typeof raw.focusArea === 'string' && raw.focusArea.trim().length > 0
        ? raw.focusArea.trim()
        : 'Core Prep',
    estimatedHours: Number.isFinite(hrs) && hrs > 0 ? Math.min(12, hrs) : 1,
    deliverable:
      typeof raw.deliverable === 'string' && raw.deliverable.trim().length > 0
        ? raw.deliverable.trim()
        : 'Completed daily milestone',
    completed: Boolean(raw.completed),
  };
}

function normalizeWeekPlan(raw: unknown, index: number): WeekPlan | null {
  if (!isPlainObject(raw)) return null;
  if ('tasks' in raw && raw.tasks !== undefined && !Array.isArray(raw.tasks)) {
    return null;
  }
  const weekNumber =
    typeof raw.weekNumber === 'number' && Number.isFinite(raw.weekNumber)
      ? clampWeekNumber(raw.weekNumber, index + 1)
      : index + 1;

  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : [];
  const tasks = rawTasks
    .map((t, tIdx) => normalizeDailyTask(t, weekNumber, tIdx))
    .filter((t): t is DailyTask => t !== null);

  return {
    weekNumber,
    theme:
      typeof raw.theme === 'string' && raw.theme.trim().length > 0
        ? raw.theme.trim()
        : `Week ${weekNumber} Plan`,
    goal:
      typeof raw.goal === 'string' && raw.goal.trim().length > 0
        ? raw.goal.trim()
        : 'Complete planned daily tasks.',
    tasks,
  };
}

function normalizeSkillGapItems(raw: unknown): SkillGapItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isPlainObject)
    .map((item) => ({
      skill: typeof item.skill === 'string' ? item.skill.trim() : '',
      reason: typeof item.reason === 'string' ? item.reason.trim() : '',
      ...(typeof item.level === 'string' && item.level.trim() ? { level: item.level.trim() } : {}),
    }))
    .filter((item) => item.skill.length > 0);
}

function normalizePriorities(raw: unknown): PriorityItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isPlainObject)
    .map((item, idx): PriorityItem => {
      const impact: PriorityItem['impact'] =
        item.impact === 'Critical' || item.impact === 'High' || item.impact === 'Medium'
          ? item.impact
          : 'High';
      return {
        rank:
          typeof item.rank === 'number' && Number.isFinite(item.rank)
            ? Math.max(1, Math.round(item.rank))
            : idx + 1,
        priority: typeof item.priority === 'string' ? item.priority.trim() : '',
        impact,
        reason: typeof item.reason === 'string' ? item.reason.trim() : '',
      };
    })
    .filter((item) => item.priority.length > 0);
}

function normalizeSkillGap(raw: unknown): SkillGapAnalysis {
  if (!isPlainObject(raw)) {
    return {
      summary: '',
      strengths: [],
      gaps: [],
      priorities: [],
    };
  }
  return {
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    strengths: normalizeSkillGapItems(raw.strengths),
    gaps: normalizeSkillGapItems(raw.gaps),
    priorities: normalizePriorities(raw.priorities),
  };
}

function normalizeProjects(raw: unknown): RecommendedProject[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isPlainObject)
    .map((proj, idx) => ({
      id:
        typeof proj.id === 'string' && proj.id.trim().length > 0
          ? proj.id.trim()
          : `proj-${idx + 1}`,
      title:
        typeof proj.title === 'string' && proj.title.trim().length > 0
          ? proj.title.trim()
          : `Recommended Project ${idx + 1}`,
      gapClosed: typeof proj.gapClosed === 'string' ? proj.gapClosed : 'Core interview readiness',
      whyItMatters: typeof proj.whyItMatters === 'string' ? proj.whyItMatters : '',
      features: toStringArray(proj.features),
      techStack: toStringArray(proj.techStack),
      readmeOutline: typeof proj.readmeOutline === 'string' ? proj.readmeOutline : '',
    }))
    .filter((proj) => proj.title.length > 0);
}

function normalizePendingCheckIn(raw: unknown): CheckInProposal | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.proposedTheme !== 'string' || !Array.isArray(raw.proposedTasks)) {
    return null;
  }
  const targetWeek = clampWeekNumber(raw.targetWeek, 2);
  const reviewedWeek = clampWeekNumber(raw.reviewedWeek, Math.max(1, targetWeek - 1));
  const proposedTasks = raw.proposedTasks
    .map((t, idx) => normalizeDailyTask(t, targetWeek, idx))
    .filter((t): t is DailyTask => t !== null);

  return {
    reviewedWeek,
    targetWeek,
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    changesExplanation: toStringArray(raw.changesExplanation),
    proposedTheme: raw.proposedTheme,
    proposedGoal: typeof raw.proposedGoal === 'string' ? raw.proposedGoal : '',
    proposedTasks,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    status:
      raw.status === 'accepted' || raw.status === 'edited' || raw.status === 'pending'
        ? raw.status
        : 'pending',
  };
}

function normalizeCheckInHistory(raw: unknown): CheckInHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isPlainObject).map((item, idx) => ({
    id: typeof item.id === 'string' && item.id ? item.id : `checkin-${idx + 1}`,
    reviewedWeek: clampWeekNumber(item.reviewedWeek, 1),
    targetWeek: clampWeekNumber(item.targetWeek, 2),
    doneCount: typeof item.doneCount === 'number' && Number.isFinite(item.doneCount) ? item.doneCount : 0,
    missedCount:
      typeof item.missedCount === 'number' && Number.isFinite(item.missedCount)
        ? item.missedCount
        : 0,
    studentNote: typeof item.studentNote === 'string' ? item.studentNote : '',
    changesExplanation: toStringArray(item.changesExplanation),
    actionTaken: item.actionTaken === 'edited' ? 'edited' : 'accepted',
    timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
  }));
}

export function normalizeCareerState(raw: unknown): CareerPlanState | null {
  if (!isPlainObject(raw)) return null;

  const profile = normalizeStudentProfile(raw.profile);
  if (!profile) return null;

  // An old/partial CareerPlanState must have either an array roadmap or an object skillGap
  const hasValidRoadmap = Array.isArray(raw.roadmap);
  const hasValidSkillGap = isPlainObject(raw.skillGap);
  if (!hasValidRoadmap && !hasValidSkillGap) {
    return null;
  }

  // If roadmap is present with a non-array corrupt value, reject as corrupted
  if ('roadmap' in raw && raw.roadmap !== undefined && !Array.isArray(raw.roadmap)) {
    return null;
  }

  const roadmap = hasValidRoadmap
    ? (raw.roadmap as unknown[])
        .map((w, idx) => normalizeWeekPlan(w, idx))
        .filter((w): w is WeekPlan => w !== null)
    : [];

  // If roadmap array was non-empty in storage but every entry was invalid/corrupt, reject
  if (hasValidRoadmap && (raw.roadmap as unknown[]).length > 0 && roadmap.length === 0) {
    return null;
  }

  return {
    profile,
    skillGap: normalizeSkillGap(raw.skillGap),
    roadmap,
    projects: normalizeProjects(raw.projects),
    currentWeek: clampWeekNumber(raw.currentWeek, 1),
    pendingCheckIn: normalizePendingCheckIn(raw.pendingCheckIn),
    checkInHistory: normalizeCheckInHistory(raw.checkInHistory),
    isSampleFallback: Boolean(raw.isSampleFallback),
    generatedAt:
      typeof raw.generatedAt === 'string' && raw.generatedAt.trim().length > 0
        ? raw.generatedAt
        : new Date().toISOString(),
  };
}

export function normalizeUiState(
  raw: unknown,
  careerState: CareerPlanState | null
): PersistedUiState | null {
  if (!isPlainObject(raw)) return null;
  const fallbackWeek = careerState?.currentWeek ?? 1;
  const activeTab = VALID_TABS.includes(raw.activeTab as PersistedTab)
    ? (raw.activeTab as PersistedTab)
    : 'skill-gap';

  let selectedWeek = clampWeekNumber(raw.selectedWeek, fallbackWeek);
  if (careerState && careerState.roadmap.length > 0) {
    const hasSelected = careerState.roadmap.some((w) => w.weekNumber === selectedWeek);
    if (!hasSelected) {
      selectedWeek = careerState.roadmap[0].weekNumber;
    }
  }

  const reviewedWeek = Math.min(3, clampWeekNumber(raw.reviewedWeek, fallbackWeek));
  const isEditingProfile = careerState ? Boolean(raw.isEditingProfile) : false;

  return {
    activeTab: careerState ? activeTab : 'skill-gap',
    selectedWeek,
    reviewedWeek,
    isEditingProfile,
  };
}

export function restoreWorkspaceFromStorage(storageArg?: StorageLike): RestoredWorkspace {
  const storage = getBrowserStorage(storageArg);
  const blank = createBlankProfile();
  const defaultUi = createDefaultUiState(1);

  if (!storage) {
    return {
      careerState: null,
      draftProfile: blank,
      uiState: defaultUi,
      hasCorruptedData: false,
      corruptedMessage: null,
    };
  }

  let hasCorruptedData = false;
  let careerState: CareerPlanState | null = null;
  let draftProfile: StudentProfile | null = null;

  try {
    const rawCareer = storage.getItem(CAREER_STATE_KEY);
    if (rawCareer && rawCareer.trim().length > 0) {
      const parsedCareer: unknown = JSON.parse(rawCareer);
      const normalizedCareer = normalizeCareerState(parsedCareer);
      if (normalizedCareer) {
        careerState = normalizedCareer;
      } else {
        hasCorruptedData = true;
      }
    }
  } catch {
    hasCorruptedData = true;
  }

  try {
    const rawDraft = storage.getItem(DRAFT_PROFILE_KEY);
    if (rawDraft && rawDraft.trim().length > 0) {
      const parsedDraft: unknown = JSON.parse(rawDraft);
      const normalizedDraft = normalizeStudentProfile(parsedDraft);
      if (normalizedDraft) {
        draftProfile = normalizedDraft;
      } else if (!careerState) {
        hasCorruptedData = true;
      }
    }
  } catch {
    if (!careerState) {
      hasCorruptedData = true;
    }
  }

  let uiState = createDefaultUiState(careerState?.currentWeek ?? 1);
  try {
    const rawUi = storage.getItem(UI_STATE_KEY);
    if (rawUi && rawUi.trim().length > 0) {
      const parsedUi: unknown = JSON.parse(rawUi);
      const normalizedUi = normalizeUiState(parsedUi, careerState);
      if (normalizedUi) {
        uiState = normalizedUi;
      } else {
        hasCorruptedData = true;
      }
    }
  } catch {
    hasCorruptedData = true;
  }

  const effectiveDraft =
    uiState.isEditingProfile && draftProfile
      ? draftProfile
      : careerState
        ? careerState.profile
        : draftProfile ?? blank;

  return {
    careerState,
    draftProfile: effectiveDraft,
    uiState,
    hasCorruptedData,
    corruptedMessage: hasCorruptedData
      ? 'Some saved PrepOS data in your browser is corrupted or unreadable. Reset saved data to start cleanly.'
      : null,
  };
}

export function loadCareerState(storageArg?: StorageLike): CareerPlanState | null {
  return restoreWorkspaceFromStorage(storageArg).careerState;
}

export function saveCareerState(state: CareerPlanState, storageArg?: StorageLike): void {
  const storage = getBrowserStorage(storageArg);
  if (!storage) return;
  try {
    storage.setItem(CAREER_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function clearCareerState(storageArg?: StorageLike): void {
  const storage = getBrowserStorage(storageArg);
  if (!storage) return;
  try {
    storage.removeItem(CAREER_STATE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

export function clearAllSavedState(storageArg?: StorageLike): void {
  const storage = getBrowserStorage(storageArg);
  if (!storage) return;
  try {
    storage.removeItem(CAREER_STATE_KEY);
    storage.removeItem(DRAFT_PROFILE_KEY);
    storage.removeItem(UI_STATE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

export function loadDraftProfile(storageArg?: StorageLike): StudentProfile | null {
  const storage = getBrowserStorage(storageArg);
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_PROFILE_KEY);
    if (!raw || !raw.trim()) return null;
    const parsed: unknown = JSON.parse(raw);
    return normalizeStudentProfile(parsed);
  } catch {
    return null;
  }
}

export function saveDraftProfile(profile: StudentProfile, storageArg?: StorageLike): void {
  const storage = getBrowserStorage(storageArg);
  if (!storage) return;
  try {
    storage.setItem(DRAFT_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function saveUiState(uiState: PersistedUiState, storageArg?: StorageLike): void {
  const storage = getBrowserStorage(storageArg);
  if (!storage) return;
  try {
    storage.setItem(UI_STATE_KEY, JSON.stringify(uiState));
  } catch {
    // Ignore quota errors cleanly
  }
}
