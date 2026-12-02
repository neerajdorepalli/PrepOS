import type {
  DailyTask,
  StudentProfile,
  WeekPlan,
} from '../types/prepos.ts';

export interface ProfileValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateStudentProfile(profile: StudentProfile): ProfileValidationResult {
  const errors: Record<string, string> = {};

  if (!profile.year) {
    errors.year = 'Select your current B.Tech year.';
  }
  if (!profile.branch || profile.branch.trim().length < 2) {
    errors.branch = 'Enter your engineering branch (e.g. CSE, IT, ECE).';
  }
  if (!profile.targetRole || profile.targetRole.trim().length < 2) {
    errors.targetRole = 'Enter the role you are aiming for.';
  }
  if (!Array.isArray(profile.targetCompanies) || profile.targetCompanies.filter((c) => c.trim()).length === 0) {
    errors.targetCompanies = 'Add at least one target product company.';
  }
  if (!Array.isArray(profile.skills) || profile.skills.length === 0) {
    errors.skills = 'Rate at least one skill from 1 to 5.';
  }
  if (
    typeof profile.studyHoursPerDay !== 'number' ||
    Number.isNaN(profile.studyHoursPerDay) ||
    profile.studyHoursPerDay < 0.5 ||
    profile.studyHoursPerDay > 12
  ) {
    errors.studyHoursPerDay = 'Study hours per day must be between 0.5 and 12.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function toggleTaskCompletion(
  roadmap: WeekPlan[],
  weekNumber: number,
  taskId: string
): WeekPlan[] {
  return roadmap.map((week) => {
    if (week.weekNumber !== weekNumber) {
      return week;
    }
    return {
      ...week,
      tasks: week.tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      ),
    };
  });
}

export interface WeekProgressSummary {
  total: number;
  completed: number;
  missed: number;
  completionPct: number;
  doneTasks: DailyTask[];
  missedTasks: DailyTask[];
  plannedHours: number;
  completedHours: number;
}

export function summarizeWeekProgress(week: WeekPlan | undefined): WeekProgressSummary {
  if (!week || !Array.isArray(week.tasks) || week.tasks.length === 0) {
    return {
      total: 0,
      completed: 0,
      missed: 0,
      completionPct: 0,
      doneTasks: [],
      missedTasks: [],
      plannedHours: 0,
      completedHours: 0,
    };
  }

  const doneTasks = week.tasks.filter((t) => t.completed);
  const missedTasks = week.tasks.filter((t) => !t.completed);
  const total = week.tasks.length;
  const completed = doneTasks.length;
  const missed = missedTasks.length;
  const completionPct = Math.round((completed / total) * 100);
  const plannedHours = Number(
    week.tasks.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0).toFixed(1)
  );
  const completedHours = Number(
    doneTasks.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0).toFixed(1)
  );

  return {
    total,
    completed,
    missed,
    completionPct,
    doneTasks,
    missedTasks,
    plannedHours,
    completedHours,
  };
}

export interface OverallProgressSummary {
  totalTasks: number;
  completedTasks: number;
  overallPct: number;
  totalHoursPlanned: number;
  totalHoursCompleted: number;
}

export function computeOverallProgress(roadmap: WeekPlan[]): OverallProgressSummary {
  let totalTasks = 0;
  let completedTasks = 0;
  let totalHoursPlanned = 0;
  let totalHoursCompleted = 0;

  for (const week of roadmap) {
    for (const task of week.tasks) {
      totalTasks += 1;
      const hrs = Number(task.estimatedHours) || 0;
      totalHoursPlanned += hrs;
      if (task.completed) {
        completedTasks += 1;
        totalHoursCompleted += hrs;
      }
    }
  }

  return {
    totalTasks,
    completedTasks,
    overallPct: totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100),
    totalHoursPlanned: Number(totalHoursPlanned.toFixed(1)),
    totalHoursCompleted: Number(totalHoursCompleted.toFixed(1)),
  };
}

export function applyCheckInPlan(
  roadmap: WeekPlan[],
  targetWeek: number,
  updatedTheme: string,
  updatedGoal: string,
  updatedTasks: DailyTask[]
): WeekPlan[] {
  const sanitizedTasks = updatedTasks.map((task, idx) => ({
    ...task,
    id: task.id || `w${targetWeek}-d${idx + 1}`,
    day: task.day || idx + 1,
    estimatedHours: Math.max(0.25, Number(task.estimatedHours) || 1),
    completed: Boolean(task.completed),
  }));

  const exists = roadmap.some((w) => w.weekNumber === targetWeek);
  if (!exists) {
    return [
      ...roadmap,
      {
        weekNumber: targetWeek,
        theme: updatedTheme,
        goal: updatedGoal,
        tasks: sanitizedTasks,
      },
    ];
  }

  return roadmap.map((week) =>
    week.weekNumber === targetWeek
      ? {
          ...week,
          theme: updatedTheme,
          goal: updatedGoal,
          tasks: sanitizedTasks,
        }
      : week
  );
}

export function extractFriendlyErrorMessage(err: unknown): string {
  if (!err) {
    return 'Something went wrong while reaching the AI career advisor. Please retry.';
  }

  const raw =
    typeof err === 'string'
      ? err
      : err instanceof Error
        ? err.message
        : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : '';

  const trimmed = raw.trim();
  const looksLikeJsonOrStack =
    trimmed.startsWith('{') ||
    trimmed.startsWith('[') ||
    trimmed.includes('"error"') ||
    trimmed.includes('stack') ||
    trimmed.includes('SyntaxError') ||
    trimmed.includes('TypeError');

  if (!trimmed || looksLikeJsonOrStack) {
    return 'Our AI placement advisor is temporarily unavailable. Your profile and progress are safe — please try again.';
  }

  if (trimmed.length > 220) {
    return 'Our AI placement advisor ran into a temporary delay. Please click Retry to try again.';
  }

  return trimmed;
}
