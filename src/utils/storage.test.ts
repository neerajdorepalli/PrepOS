import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_STATE_KEY,
  clearAllSavedState,
  DRAFT_PROFILE_KEY,
  restoreWorkspaceFromStorage,
  saveCareerState,
  saveDraftProfile,
  saveUiState,
  UI_STATE_KEY,
  type StorageLike,
} from './storage.ts';
import {
  DEMO_PROJECTS,
  DEMO_ROADMAP,
  DEMO_SKILL_GAP,
  DEMO_STUDENT_PROFILE,
} from '../data/demoStudent.ts';
import type { CareerPlanState } from '../types/prepos.ts';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('restoreWorkspaceFromStorage handles empty storage cleanly', () => {
  const storage = createMemoryStorage();
  const res = restoreWorkspaceFromStorage(storage);

  assert.equal(res.careerState, null);
  assert.equal(res.hasCorruptedData, false);
  assert.equal(res.corruptedMessage, null);
  assert.equal(res.uiState.activeTab, 'skill-gap');
  assert.equal(res.uiState.selectedWeek, 1);
  assert.equal(res.uiState.isEditingProfile, false);
  assert.ok(res.draftProfile.skills.length > 0);
});

test('restoreWorkspaceFromStorage restores profile, plan, ticked tasks, and current page', () => {
  const storage = createMemoryStorage();
  const roadmap = DEMO_ROADMAP.map((w) => ({
    ...w,
    tasks: w.tasks.map((t) => ({ ...t })),
  }));
  roadmap[1].tasks[2].completed = true;

  const state: CareerPlanState = {
    profile: DEMO_STUDENT_PROFILE,
    skillGap: DEMO_SKILL_GAP,
    roadmap,
    projects: DEMO_PROJECTS,
    currentWeek: 2,
    pendingCheckIn: null,
    checkInHistory: [],
    isSampleFallback: false,
    generatedAt: '2026-12-02T10:00:00.000Z',
  };

  saveCareerState(state, storage);
  saveDraftProfile(DEMO_STUDENT_PROFILE, storage);
  saveUiState(
    {
      activeTab: 'roadmap',
      selectedWeek: 2,
      reviewedWeek: 2,
      isEditingProfile: false,
    },
    storage
  );

  const restored = restoreWorkspaceFromStorage(storage);
  assert.equal(restored.hasCorruptedData, false);
  assert.ok(restored.careerState);
  assert.equal(restored.careerState?.profile.name, DEMO_STUDENT_PROFILE.name);
  assert.equal(restored.careerState?.roadmap[1].tasks[2].completed, true);
  assert.equal(restored.uiState.activeTab, 'roadmap');
  assert.equal(restored.uiState.selectedWeek, 2);
  assert.equal(restored.uiState.reviewedWeek, 2);
});

test('restoreWorkspaceFromStorage recovers partial or old saved data without crashing', () => {
  const oldPartialPlan = {
    profile: {
      name: 'Riya',
      year: '4th Year',
      branch: 'IT',
      targetRole: 'Backend Engineer',
      // missing targetCompanies, skills, projectsDone, studyHoursPerDay
    },
    skillGap: {
      summary: 'Old format summary',
      strengths: [{ skill: 'Java', reason: 'Strong OOP' }],
      // missing gaps and priorities
    },
    roadmap: [
      {
        weekNumber: 1,
        theme: 'Core DSA',
        // missing goal
        tasks: [
          {
            id: 'legacy-1',
            title: 'Solve 5 array problems',
            completed: true,
            // missing day, dayLabel, focusArea, estimatedHours, deliverable
          },
        ],
      },
    ],
    // missing projects, checkInHistory, pendingCheckIn, currentWeek
  };

  const storage = createMemoryStorage({
    [CAREER_STATE_KEY]: JSON.stringify(oldPartialPlan),
    [DRAFT_PROFILE_KEY]: JSON.stringify({ targetRole: 'Backend Engineer' }),
  });

  const restored = restoreWorkspaceFromStorage(storage);
  assert.equal(restored.hasCorruptedData, false);
  assert.ok(restored.careerState);
  assert.equal(restored.careerState?.profile.name, 'Riya');
  assert.deepEqual(restored.careerState?.profile.targetCompanies, []);
  assert.ok(restored.careerState!.profile.skills.length > 0);
  assert.deepEqual(restored.careerState?.skillGap.gaps, []);
  assert.deepEqual(restored.careerState?.skillGap.priorities, []);
  assert.deepEqual(restored.careerState?.projects, []);
  assert.deepEqual(restored.careerState?.checkInHistory, []);
  assert.equal(restored.careerState?.roadmap[0].tasks[0].completed, true);
  assert.equal(restored.careerState?.roadmap[0].tasks[0].estimatedHours, 1);
  assert.equal(restored.uiState.activeTab, 'skill-gap');
});

test('restoreWorkspaceFromStorage detects corrupted JSON and incompatible structures and resets cleanly', () => {
  const brokenJsonStorage = createMemoryStorage({
    [CAREER_STATE_KEY]: '{broken json',
  });
  const res1 = restoreWorkspaceFromStorage(brokenJsonStorage);
  assert.equal(res1.hasCorruptedData, true);
  assert.ok(res1.corruptedMessage);
  assert.equal(res1.careerState, null);

  clearAllSavedState(brokenJsonStorage);
  assert.equal(brokenJsonStorage.getItem(CAREER_STATE_KEY), null);

  const invalidObjStorage = createMemoryStorage({
    [CAREER_STATE_KEY]: JSON.stringify({ profile: { targetRole: 'SDE' }, roadmap: 'invalid-string' }),
    [UI_STATE_KEY]: '{not-valid',
  });
  const res2 = restoreWorkspaceFromStorage(invalidObjStorage);
  assert.equal(res2.hasCorruptedData, true);
  assert.ok(res2.corruptedMessage);
});
