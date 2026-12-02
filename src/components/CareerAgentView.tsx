import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  CheckInHistoryItem,
  CheckInProposal,
  DailyTask,
  StudentProfile,
  WeekPlan,
} from '../types/prepos.ts';
import { summarizeWeekProgress } from '../utils/planLogic.ts';

interface CareerAgentViewProps {
  profile: StudentProfile;
  roadmap: WeekPlan[];
  reviewedWeek: number;
  onChangeReviewedWeek: (weekNum: number) => void;
  pendingProposal: CheckInProposal | null;
  checkInHistory: CheckInHistoryItem[];
  onRunCheckIn: (reviewedWeek: number, studentNote: string) => void;
  onAcceptProposal: (proposal: CheckInProposal, studentNote: string) => void;
  onSaveEditedProposal: (
    proposal: CheckInProposal,
    editedTheme: string,
    editedGoal: string,
    editedTasks: DailyTask[],
    studentNote: string
  ) => void;
  onDiscardProposal: () => void;
  isCheckingIn: boolean;
  checkInError: string | null;
}

export function CareerAgentView({
  profile,
  roadmap,
  reviewedWeek,
  onChangeReviewedWeek,
  pendingProposal,
  checkInHistory,
  onRunCheckIn,
  onAcceptProposal,
  onSaveEditedProposal,
  onDiscardProposal,
  isCheckingIn,
  checkInError,
}: CareerAgentViewProps) {
  const [studentNote, setStudentNote] = useState('');
  const [isEditingProposal, setIsEditingProposal] = useState(false);
  const [draftTheme, setDraftTheme] = useState('');
  const [draftGoal, setDraftGoal] = useState('');
  const [draftTasks, setDraftTasks] = useState<DailyTask[]>([]);

  const weekObj = roadmap.find((w) => w.weekNumber === reviewedWeek) ?? roadmap[0];
  const progress = summarizeWeekProgress(weekObj);
  const targetWeek = Math.min(4, reviewedWeek + 1);

  const startEditingProposal = () => {
    if (!pendingProposal) return;
    setDraftTheme(pendingProposal.proposedTheme);
    setDraftGoal(pendingProposal.proposedGoal);
    setDraftTasks(pendingProposal.proposedTasks.map((t) => ({ ...t })));
    setIsEditingProposal(true);
  };

  const updateDraftTask = (index: number, patch: Partial<DailyTask>) => {
    setDraftTasks((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const addDraftTask = () => {
    const nextDay = draftTasks.length + 1;
    setDraftTasks((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        day: nextDay,
        dayLabel: `Day ${nextDay}`,
        title: 'Focused practice session',
        focusArea: 'Custom',
        estimatedHours: Math.min(profile.studyHoursPerDay, 1.5),
        deliverable: 'Completed task deliverable',
        completed: false,
      },
    ]);
  };

  const removeDraftTask = (index: number) => {
    setDraftTasks((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <section aria-labelledby="agent-heading" className="space-y-6">
      {/* Agent Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>Career Agent · Saved automatically in browser storage</span>
            </div>
            <h1 id="agent-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
              Weekly Check-In & Re-Planner
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="review-week-select" className="text-xs font-medium text-slate-600">
              Reviewing:
            </label>
            <select
              id="review-week-select"
              value={reviewedWeek}
              onChange={(e) => onChangeReviewedWeek(Number(e.target.value))}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {roadmap.slice(0, 3).map((w) => (
                <option key={w.weekNumber} value={w.weekNumber}>
                  Week {w.weekNumber} ({summarizeWeekProgress(w).completed}/{w.tasks.length} done)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Done vs Missed Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
          <div className="rounded-xl bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Done in Week {reviewedWeek}</span>
              </span>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {progress.doneTasks.length} tasks
              </span>
            </div>
            {progress.doneTasks.length === 0 ? (
              <p className="text-xs text-slate-500">
                No tasks ticked off yet. You can still run a check-in or tick tasks on the 4-Week Plan tab.
              </p>
            ) : (
              <ul className="space-y-1 text-xs text-slate-700">
                {progress.doneTasks.map((t) => (
                  <li key={t.id} className="truncate">
                    · {t.dayLabel}: {t.title}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <XCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span>Missed / Pending in Week {reviewedWeek}</span>
              </span>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {progress.missedTasks.length} tasks
              </span>
            </div>
            {progress.missedTasks.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">
                All tasks completed! Next week can accelerate into tougher interview rounds.
              </p>
            ) : (
              <ul className="space-y-1 text-xs text-slate-700">
                {progress.missedTasks.map((t) => (
                  <li key={t.id} className="truncate">
                    · {t.dayLabel}: {t.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Reflection Note & Trigger */}
        <div className="space-y-3 pt-2">
          <label htmlFor="checkin-note" className="block text-sm font-medium text-slate-900">
            Weekly reflection note <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <textarea
            id="checkin-note"
            rows={2}
            value={studentNote}
            onChange={(e) => setStudentNote(e.target.value)}
            placeholder="e.g. College mid-sems took extra time on Thursday, struggled with tree recursion, want more SQL practice."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />

          {checkInError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm text-red-800">{checkInError}</p>
              </div>
              <button
                type="button"
                onClick={() => onRunCheckIn(reviewedWeek, studentNote)}
                disabled={isCheckingIn}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Agent will adapt Week {targetWeek} to fit your {profile.studyHoursPerDay} hr/day schedule.
            </p>
            <button
              type="button"
              onClick={() => {
                setIsEditingProposal(false);
                onRunCheckIn(reviewedWeek, studentNote);
              }}
              disabled={isCheckingIn}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>
                {isCheckingIn
                  ? `Re-planning Week ${targetWeek}...`
                  : `Run Weekly Check-In & Re-Plan Week ${targetWeek}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Proposal Review / Accept or Edit */}
      {pendingProposal && (
        <div
          aria-labelledby="proposal-heading"
          className="bg-white border border-blue-200 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold text-blue-700">
                Proposed Week {pendingProposal.targetWeek} Re-Plan
              </p>
              <h2 id="proposal-heading" className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                {pendingProposal.proposedTheme}
              </h2>
            </div>

            {!isEditingProposal && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={startEditingProposal}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50"
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  <span>Edit Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAcceptProposal(pendingProposal, studentNote)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Accept Plan</span>
                </button>
              </div>
            )}
          </div>

          {/* Why Next Week Changed */}
          <div className="rounded-xl bg-slate-50 p-4 space-y-2">
            <h3 className="text-xs font-semibold text-slate-700">What changed & why</h3>
            <p className="text-sm text-slate-800">{pendingProposal.summary}</p>
            <ul className="space-y-1.5 text-sm text-slate-600 pt-1">
              {pendingProposal.changesExplanation.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-xs text-blue-700 pt-0.5 tabular-nums">
                    {idx + 1}.
                  </span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Either Preview Mode or Inline Edit Mode */}
          {!isEditingProposal ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                <strong className="font-semibold text-slate-900">Goal:</strong> {pendingProposal.proposedGoal}
              </p>
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {pendingProposal.proposedTasks.map((t) => (
                  <li key={t.id} className="p-3.5 sm:px-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        <span className="font-mono font-medium text-slate-700 tabular-nums">{t.dayLabel}</span> · {t.focusArea}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mt-0.5">{t.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">Deliverable: {t.deliverable}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                      {t.estimatedHours}h
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onDiscardProposal}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 py-1.5 px-2"
                >
                  Discard proposal
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-theme" className="block text-xs font-medium text-slate-700 mb-1">
                    Week {pendingProposal.targetWeek} Theme
                  </label>
                  <input
                    id="edit-theme"
                    type="text"
                    value={draftTheme}
                    onChange={(e) => setDraftTheme(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="edit-goal" className="block text-xs font-medium text-slate-700 mb-1">
                    Week Goal
                  </label>
                  <input
                    id="edit-goal"
                    type="text"
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {draftTasks.map((t, idx) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        {t.dayLabel}
                      </span>
                      {draftTasks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDraftTask(idx)}
                          aria-label={`Remove ${t.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="text"
                        aria-label={`Task ${idx + 1} title`}
                        value={t.title}
                        onChange={(e) => updateDraftTask(idx, { title: e.target.value })}
                        className="sm:col-span-7 min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                      />
                      <input
                        type="text"
                        aria-label={`Task ${idx + 1} focus area`}
                        value={t.focusArea}
                        onChange={(e) => updateDraftTask(idx, { focusArea: e.target.value })}
                        className="sm:col-span-3 min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                      />
                      <input
                        type="number"
                        step={0.5}
                        min={0.5}
                        max={12}
                        aria-label={`Task ${idx + 1} hours`}
                        value={t.estimatedHours}
                        onChange={(e) =>
                          updateDraftTask(idx, { estimatedHours: Number(e.target.value) || 1 })
                        }
                        className="sm:col-span-2 min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono text-slate-900 tabular-nums"
                      />
                    </div>
                    <input
                      type="text"
                      aria-label={`Task ${idx + 1} deliverable`}
                      value={t.deliverable}
                      onChange={(e) => updateDraftTask(idx, { deliverable: e.target.value })}
                      placeholder="Deliverable"
                      className="w-full min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={addDraftTask}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Task</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingProposal(false)}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveEditedProposal(
                        pendingProposal,
                        draftTheme,
                        draftGoal,
                        draftTasks,
                        studentNote
                      );
                      setIsEditingProposal(false);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Save Edited Plan</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Check-in History */}
      {checkInHistory.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Check-In Log</h2>
          <ul className="divide-y divide-slate-100">
            {checkInHistory.map((item) => (
              <li key={item.id} className="py-3 first:pt-1 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-800">
                    Week {item.reviewedWeek} → Week {item.targetWeek} ({item.actionTaken})
                  </span>
                  <span className="font-mono tabular-nums">
                    {item.doneCount} done · {item.missedCount} missed
                  </span>
                </div>
                {item.changesExplanation[0] && (
                  <p className="text-xs text-slate-600">{item.changesExplanation[0]}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
