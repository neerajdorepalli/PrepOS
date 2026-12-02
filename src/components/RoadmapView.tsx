import { Bot, Check, Clock } from 'lucide-react';
import type { StudentProfile, WeekPlan } from '../types/prepos.ts';
import { computeOverallProgress, summarizeWeekProgress } from '../utils/planLogic.ts';

interface RoadmapViewProps {
  profile: StudentProfile;
  roadmap: WeekPlan[];
  selectedWeek: number;
  onSelectWeek: (weekNumber: number) => void;
  onToggleTask: (weekNumber: number, taskId: string) => void;
  onOpenCheckIn: (weekNumber: number) => void;
}

export function RoadmapView({
  profile,
  roadmap,
  selectedWeek,
  onSelectWeek,
  onToggleTask,
  onOpenCheckIn,
}: RoadmapViewProps) {
  const activeWeek = roadmap.find((w) => w.weekNumber === selectedWeek) ?? roadmap[0];
  const weekSummary = summarizeWeekProgress(activeWeek);
  const overall = computeOverallProgress(roadmap);

  if (!activeWeek) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
        <p className="text-sm text-slate-600">No 4-week roadmap generated yet.</p>
      </div>
    );
  }

  return (
    <section aria-labelledby="roadmap-heading" className="space-y-6">
      {/* Header & Overall Metric Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 id="roadmap-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
              4-Week Placement Roadmap
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Sized for <span className="font-mono font-medium text-slate-800 tabular-nums">{profile.studyHoursPerDay} hrs/day</span> · {profile.targetRole}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenCheckIn(activeWeek.weekNumber)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-sm font-semibold hover:bg-blue-100 transition-colors shrink-0"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Check in on Week {activeWeek.weekNumber}</span>
          </button>
        </div>

        {/* 4-Column Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Overall Completion</p>
            <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {overall.overallPct}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Tasks Ticked Off</p>
            <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {overall.completedTasks}/{overall.totalTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Week {activeWeek.weekNumber} Progress</p>
            <p className="text-xl font-bold font-mono text-blue-700 tabular-nums mt-0.5">
              {weekSummary.completed}/{weekSummary.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Week {activeWeek.weekNumber} Hours</p>
            <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
              {weekSummary.completedHours}/{weekSummary.plannedHours}h
            </p>
          </div>
        </div>

        {/* Week Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Select roadmap week"
          className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl"
        >
          {roadmap.map((week) => {
            const isSelected = week.weekNumber === activeWeek.weekNumber;
            const summary = summarizeWeekProgress(week);
            return (
              <button
                key={week.weekNumber}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectWeek(week.weekNumber)}
                className={`min-h-[44px] px-2 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 ${
                  isSelected
                    ? 'bg-white text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="whitespace-nowrap">Week {week.weekNumber}</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {summary.completed}/{summary.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Week Detail & Daily Checklist */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Week {activeWeek.weekNumber}: {activeWeek.theme}
            </h2>
            <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
              {weekSummary.completionPct}% complete
            </span>
          </div>
          <p className="text-sm text-slate-600">{activeWeek.goal}</p>

          {/* Clean progress bar */}
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden pt-0">
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${weekSummary.completionPct}%` }}
            />
          </div>
        </div>

        <ul className="divide-y divide-slate-100">
          {activeWeek.tasks.map((task) => (
            <li key={task.id} className="bg-white hover:bg-slate-50/70 transition-colors">
              <button
                type="button"
                role="checkbox"
                aria-checked={task.completed}
                aria-label={`${task.completed ? 'Uncheck' : 'Complete'} ${task.dayLabel}: ${task.title}`}
                onClick={() => onToggleTask(activeWeek.weekNumber, task.id)}
                className="w-full text-left px-5 sm:px-6 py-4 flex items-start gap-4 min-h-[60px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
              >
                {/* Accessible 24px visual box inside 44px touch alignment */}
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-6 w-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    task.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-300 text-transparent hover:border-blue-500'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[2.5]" />
                </span>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700 tabular-nums">
                        {task.dayLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{task.focusArea}</span>
                      {task.completed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-700">Done</span>
                        </>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 tabular-nums shrink-0">
                      <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{task.estimatedHours}h</span>
                    </span>
                  </div>

                  <p
                    className={`text-sm sm:text-base font-semibold leading-snug ${
                      task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </p>

                  <p className="text-xs sm:text-sm text-slate-600">
                    Deliverable: {task.deliverable}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
