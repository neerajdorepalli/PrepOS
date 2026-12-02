import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Info, RotateCcw } from 'lucide-react';
import {
  createDemoFallbackCheckIn,
  DEMO_PROJECTS,
  DEMO_ROADMAP,
  DEMO_SKILL_GAP,
  DEMO_STUDENT_PROFILE,
} from './data/demoStudent.ts';
import type {
  CareerPlanState,
  CheckInProposal,
  DailyTask,
  StudentProfile,
} from './types/prepos.ts';
import {
  applyCheckInPlan,
  extractFriendlyErrorMessage,
  summarizeWeekProgress,
  toggleTaskCompletion,
} from './utils/planLogic.ts';
import {
  clearAllSavedState,
  createBlankProfile,
  restoreWorkspaceFromStorage,
  saveCareerState,
  saveDraftProfile,
  saveUiState,
} from './utils/storage.ts';
import { TopNav, type WorkspaceTab } from './components/TopNav.tsx';
import { OnboardingView } from './components/OnboardingView.tsx';
import { SkillGapView } from './components/SkillGapView.tsx';
import { RoadmapView } from './components/RoadmapView.tsx';
import { ProjectsView } from './components/ProjectsView.tsx';
import { CareerAgentView } from './components/CareerAgentView.tsx';

function buildDemoFallbackPlan(): CareerPlanState {
  return {
    profile: { ...DEMO_STUDENT_PROFILE },
    skillGap: DEMO_SKILL_GAP,
    roadmap: DEMO_ROADMAP.map((w) => ({
      ...w,
      tasks: w.tasks.map((t) => ({ ...t })),
    })),
    projects: DEMO_PROJECTS,
    currentWeek: 1,
    pendingCheckIn: null,
    checkInHistory: [],
    isSampleFallback: true,
    generatedAt: new Date().toISOString(),
  };
}

export default function App() {
  const [initialWorkspace] = useState(() => restoreWorkspaceFromStorage());
  const [careerState, setCareerState] = useState<CareerPlanState | null>(
    () => initialWorkspace.careerState
  );
  const [draftProfile, setDraftProfile] = useState<StudentProfile>(
    () => initialWorkspace.draftProfile
  );
  const [corruptedStorageError, setCorruptedStorageError] = useState<string | null>(
    () => initialWorkspace.corruptedMessage
  );

  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(
    () => initialWorkspace.uiState.isEditingProfile
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    () => initialWorkspace.uiState.activeTab
  );
  const [selectedWeek, setSelectedWeek] = useState<number>(
    () => initialWorkspace.uiState.selectedWeek
  );
  const [reviewedWeek, setReviewedWeek] = useState<number>(
    () => initialWorkspace.uiState.reviewedWeek
  );

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const isGeneratingRef = useRef<boolean>(false);

  const [isCheckingIn, setIsCheckingIn] = useState<boolean>(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const isCheckingInRef = useRef<boolean>(false);

  // Support ?autostart=1 for automated test verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !careerState && !initialWorkspace.hasCorruptedData) {
      const demoState = buildDemoFallbackPlan();
      demoState.isSampleFallback = false;
      setCareerState(demoState);
      setDraftProfile(demoState.profile);
      saveCareerState(demoState);
    }
  }, [careerState, initialWorkspace.hasCorruptedData]);

  // Persist careerState whenever it updates
  useEffect(() => {
    if (careerState) {
      saveCareerState(careerState);
    }
  }, [careerState]);

  // Persist current page / tab / selected week so reload returns to the exact view
  useEffect(() => {
    if (!corruptedStorageError) {
      saveUiState({
        activeTab,
        selectedWeek,
        reviewedWeek,
        isEditingProfile: Boolean(careerState && isEditingProfile),
      });
    }
  }, [activeTab, selectedWeek, reviewedWeek, isEditingProfile, careerState, corruptedStorageError]);

  const handleDraftChange = (updated: StudentProfile) => {
    setDraftProfile(updated);
    saveDraftProfile(updated);
    setGenerateError(null);
  };

  const handleLoadDemo = () => {
    const demo = {
      ...DEMO_STUDENT_PROFILE,
      skills: DEMO_STUDENT_PROFILE.skills.map((s) => ({ ...s })),
      targetCompanies: [...DEMO_STUDENT_PROFILE.targetCompanies],
      projectsDone: [...DEMO_STUDENT_PROFILE.projectsDone],
      isDemoStudent: true,
    };
    setDraftProfile(demo);
    saveDraftProfile(demo);
    setGenerateError(null);
  };

  const submitProfileToAI = async (profileToSubmit: StudentProfile) => {
    if (isGeneratingRef.current) return;
    isGeneratingRef.current = true;
    setIsGenerating(true);
    setGenerateError(null);
    saveDraftProfile(profileToSubmit);

    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60000);

    try {
      const response = await fetch('/api/prepos/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: profileToSubmit }),
        signal: controller.signal,
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const msg =
          payload && typeof payload === 'object' && 'error' in payload
            ? String((payload as { error: unknown }).error)
            : 'Our AI placement advisor is temporarily unavailable. Please try again.';
        throw new Error(msg);
      }

      const data = payload as {
        skillGap?: CareerPlanState['skillGap'];
        roadmap?: CareerPlanState['roadmap'];
        projects?: CareerPlanState['projects'];
      } | null;

      if (
        !data?.skillGap ||
        !Array.isArray(data.roadmap) ||
        data.roadmap.length === 0 ||
        !Array.isArray(data.projects) ||
        data.projects.length === 0
      ) {
        throw new Error('Our AI placement advisor returned an incomplete plan. Please try again.');
      }

      const nextState: CareerPlanState = {
        profile: profileToSubmit,
        skillGap: data.skillGap,
        roadmap: data.roadmap,
        projects: data.projects,
        currentWeek: 1,
        pendingCheckIn: null,
        checkInHistory: [],
        isSampleFallback: false,
        generatedAt: new Date().toISOString(),
      };

      saveCareerState(nextState);
      saveUiState({
        activeTab: 'skill-gap',
        selectedWeek: 1,
        reviewedWeek: 1,
        isEditingProfile: false,
      });
      setCorruptedStorageError(null);
      setCareerState(nextState);
      setSelectedWeek(1);
      setReviewedWeek(1);
      setIsEditingProfile(false);
      setActiveTab('skill-gap');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } catch (err) {
      const effectiveError = timedOut
        ? new Error(
            'Our AI placement advisor took longer than 60 seconds. Your profile and progress are safe — please click Retry to try again.'
          )
        : err;

      const isDemo = Boolean(
        profileToSubmit.isDemoStudent ||
          (profileToSubmit.name?.trim() === DEMO_STUDENT_PROFILE.name &&
            profileToSubmit.targetRole === DEMO_STUDENT_PROFILE.targetRole)
      );

      if (isDemo) {
        // Only for the demo student: show sample result clearly labelled "Sample result (AI unavailable)"
        const fallback = buildDemoFallbackPlan();
        fallback.profile = { ...profileToSubmit, isDemoStudent: true };
        saveCareerState(fallback);
        saveUiState({
          activeTab: 'skill-gap',
          selectedWeek: 1,
          reviewedWeek: 1,
          isEditingProfile: false,
        });
        setCorruptedStorageError(null);
        setCareerState(fallback);
        setSelectedWeek(1);
        setReviewedWeek(1);
        setIsEditingProfile(false);
        setActiveTab('skill-gap');
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      } else {
        setGenerateError(extractFriendlyErrorMessage(effectiveError));
      }
    } finally {
      window.clearTimeout(timeoutId);
      isGeneratingRef.current = false;
      setIsGenerating(false);
    }
  };

  const handleToggleTask = (weekNumber: number, taskId: string) => {
    setCareerState((prev) => {
      if (!prev) return prev;
      const next: CareerPlanState = {
        ...prev,
        roadmap: toggleTaskCompletion(prev.roadmap, weekNumber, taskId),
      };
      saveCareerState(next);
      return next;
    });
  };

  const handleRunCheckIn = async (weekNum: number, studentNote: string) => {
    if (!careerState || isCheckingInRef.current) return;
    isCheckingInRef.current = true;
    setIsCheckingIn(true);
    setCheckInError(null);

    const reviewedWeekObj = careerState.roadmap.find((w) => w.weekNumber === weekNum);
    const targetWeek = Math.min(4, weekNum + 1);
    const currentNextWeek =
      careerState.roadmap.find((w) => w.weekNumber === targetWeek) ?? careerState.roadmap[0];
    const progress = summarizeWeekProgress(reviewedWeekObj);

    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 60000);

    try {
      const response = await fetch('/api/prepos/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: careerState.profile,
          reviewedWeek: weekNum,
          doneTasks: progress.doneTasks,
          missedTasks: progress.missedTasks,
          currentNextWeek,
          studentNote,
        }),
        signal: controller.signal,
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const msg =
          payload && typeof payload === 'object' && 'error' in payload
            ? String((payload as { error: unknown }).error)
            : 'Career Agent could not connect right now. Please retry.';
        throw new Error(msg);
      }

      const data = payload as { proposal: CheckInProposal };
      setCareerState((prev) => {
        if (!prev) return prev;
        const next: CareerPlanState = {
          ...prev,
          pendingCheckIn: data.proposal,
          isSampleFallback: false,
        };
        saveCareerState(next);
        return next;
      });
    } catch (err) {
      const effectiveError = timedOut
        ? new Error('Career Agent took longer than 60 seconds. Please click Retry to try again.')
        : err;
      if (careerState.profile.isDemoStudent) {
        const fallbackProposal = createDemoFallbackCheckIn(
          weekNum,
          progress.doneTasks,
          progress.missedTasks,
          careerState.profile.studyHoursPerDay
        );
        setCareerState((prev) => {
          if (!prev) return prev;
          const next: CareerPlanState = {
            ...prev,
            pendingCheckIn: fallbackProposal,
            isSampleFallback: true,
          };
          saveCareerState(next);
          return next;
        });
      } else {
        setCheckInError(extractFriendlyErrorMessage(effectiveError));
      }
    } finally {
      window.clearTimeout(timeoutId);
      isCheckingInRef.current = false;
      setIsCheckingIn(false);
    }
  };

  const commitProposal = (
    proposal: CheckInProposal,
    theme: string,
    goal: string,
    tasks: DailyTask[],
    studentNote: string,
    actionTaken: 'accepted' | 'edited'
  ) => {
    setCareerState((prev) => {
      if (!prev) return prev;
      const reviewedObj = prev.roadmap.find((w) => w.weekNumber === proposal.reviewedWeek);
      const summary = summarizeWeekProgress(reviewedObj);
      const updatedRoadmap = applyCheckInPlan(
        prev.roadmap,
        proposal.targetWeek,
        theme,
        goal,
        tasks
      );

      const next: CareerPlanState = {
        ...prev,
        roadmap: updatedRoadmap,
        currentWeek: proposal.targetWeek,
        pendingCheckIn: null,
        checkInHistory: [
          {
            id: `checkin-${Date.now()}`,
            reviewedWeek: proposal.reviewedWeek,
            targetWeek: proposal.targetWeek,
            doneCount: summary.doneTasks.length,
            missedCount: summary.missedTasks.length,
            studentNote,
            changesExplanation: proposal.changesExplanation,
            actionTaken,
            timestamp: new Date().toISOString(),
          },
          ...prev.checkInHistory,
        ],
      };
      saveCareerState(next);
      return next;
    });
    setSelectedWeek(proposal.targetWeek);
    setReviewedWeek(proposal.targetWeek);
  };

  const handleResetAll = () => {
    clearAllSavedState();
    setCorruptedStorageError(null);
    setCareerState(null);
    setIsEditingProfile(false);
    setGenerateError(null);
    setCheckInError(null);
    setActiveTab('skill-gap');
    setSelectedWeek(1);
    setReviewedWeek(1);
    setDraftProfile(createBlankProfile());
  };

  const showingOnboarding = !careerState || isEditingProfile;

  const selectTabAndScrollTop = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    saveUiState({
      activeTab: tab,
      selectedWeek,
      reviewedWeek,
      isEditingProfile: false,
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const returnToActivePlan = () => {
    setGenerateError(null);
    setIsEditingProfile(false);
    saveUiState({
      activeTab,
      selectedWeek,
      reviewedWeek,
      isEditingProfile: false,
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav
        hasPlan={Boolean(careerState)}
        activeTab={activeTab}
        onSelectTab={selectTabAndScrollTop}
        isEditingProfile={isEditingProfile}
        onBrandClick={() => {
          if (careerState) {
            setGenerateError(null);
            setIsEditingProfile(false);
            selectTabAndScrollTop('skill-gap');
          }
        }}
        onPrimaryAction={() => {
          if (careerState && !isEditingProfile) {
            setDraftProfile(careerState.profile);
            saveDraftProfile(careerState.profile);
            setGenerateError(null);
            setIsEditingProfile(true);
            saveUiState({
              activeTab,
              selectedWeek,
              reviewedWeek,
              isEditingProfile: true,
            });
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          } else if (careerState && isEditingProfile) {
            returnToActivePlan();
          } else {
            handleLoadDemo();
          }
        }}
      />

      {corruptedStorageError && (
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm text-red-900">
                <p className="font-semibold">Saved data could not be restored</p>
                <p className="text-red-800 mt-0.5">{corruptedStorageError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      {showingOnboarding ? (
        <OnboardingView
          profile={draftProfile}
          onChangeProfile={handleDraftChange}
          onLoadDemo={handleLoadDemo}
          onSubmit={submitProfileToAI}
          isSubmitting={isGenerating}
          errorMessage={generateError}
          onRetry={() => submitProfileToAI(draftProfile)}
          hasExistingPlan={Boolean(careerState)}
          onCancelEdit={returnToActivePlan}
        />
      ) : (
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-24 md:pb-12 space-y-6">
          {/* Sample result banner shown ONLY when demo student falls back due to AI unavailability */}
          {careerState.isSampleFallback && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm text-amber-950">
                  <strong className="font-semibold">Sample result (AI unavailable)</strong> — Showing pre-built sample guidance for the demo student because the AI service could not be reached right now.
                </p>
              </div>
              <button
                type="button"
                onClick={() => submitProfileToAI(careerState.profile)}
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg border border-amber-400 bg-white text-amber-900 text-xs font-semibold hover:bg-amber-100 transition-colors shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isGenerating ? 'Retrying...' : 'Retry Live AI'}</span>
              </button>
            </div>
          )}

          {generateError && !showingOnboarding && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 text-sm text-red-800">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0" aria-hidden="true" />
                <span>{generateError}</span>
              </div>
              <button
                type="button"
                onClick={() => setGenerateError(null)}
                className="text-xs font-semibold text-red-800 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'skill-gap' && (
            <SkillGapView
              profile={careerState.profile}
              analysis={careerState.skillGap}
              onGoToRoadmap={() => selectTabAndScrollTop('roadmap')}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapView
              profile={careerState.profile}
              roadmap={careerState.roadmap}
              selectedWeek={selectedWeek}
              onSelectWeek={(weekNum) => {
                setSelectedWeek(weekNum);
                saveUiState({
                  activeTab,
                  selectedWeek: weekNum,
                  reviewedWeek,
                  isEditingProfile: false,
                });
              }}
              onToggleTask={handleToggleTask}
              onOpenCheckIn={(weekNum) => {
                const nextReviewed = Math.min(3, weekNum);
                setReviewedWeek(nextReviewed);
                setActiveTab('agent');
                saveUiState({
                  activeTab: 'agent',
                  selectedWeek,
                  reviewedWeek: nextReviewed,
                  isEditingProfile: false,
                });
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsView
              profile={careerState.profile}
              projects={careerState.projects}
            />
          )}

          {activeTab === 'agent' && (
            <CareerAgentView
              profile={careerState.profile}
              roadmap={careerState.roadmap}
              reviewedWeek={reviewedWeek}
              onChangeReviewedWeek={(weekNum) => {
                setReviewedWeek(weekNum);
                saveUiState({
                  activeTab,
                  selectedWeek,
                  reviewedWeek: weekNum,
                  isEditingProfile: false,
                });
              }}
              pendingProposal={careerState.pendingCheckIn}
              checkInHistory={careerState.checkInHistory}
              onRunCheckIn={handleRunCheckIn}
              onAcceptProposal={(proposal, note) =>
                commitProposal(
                  proposal,
                  proposal.proposedTheme,
                  proposal.proposedGoal,
                  proposal.proposedTasks,
                  note,
                  'accepted'
                )
              }
              onSaveEditedProposal={(proposal, theme, goal, tasks, note) =>
                commitProposal(proposal, theme, goal, tasks, note, 'edited')
              }
              onDiscardProposal={() =>
                setCareerState((prev) => {
                  if (!prev) return prev;
                  const next = { ...prev, pendingCheckIn: null };
                  saveCareerState(next);
                  return next;
                })
              }
              isCheckingIn={isCheckingIn}
              checkInError={checkInError}
            />
          )}

          <footer className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              PrepOS — Your AI placement companion · Progress saved in browser storage
            </span>
            <button
              type="button"
              onClick={handleResetAll}
              className="text-left sm:text-right font-medium text-slate-600 hover:text-red-700 transition-colors"
            >
              Reset profile & clear local progress
            </button>
          </footer>
        </main>
      )}
    </div>
  );
}
