import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCheckInPlan,
  computeOverallProgress,
  extractFriendlyErrorMessage,
  summarizeWeekProgress,
  toggleTaskCompletion,
  validateStudentProfile,
} from './planLogic.ts';
import { DEMO_ROADMAP, DEMO_STUDENT_PROFILE } from '../data/demoStudent.ts';

test('validateStudentProfile accepts valid demo student profile', () => {
  const res = validateStudentProfile(DEMO_STUDENT_PROFILE);
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, {});
});

test('validateStudentProfile catches missing required fields without silent fallback', () => {
  const res = validateStudentProfile({
    year: '2nd Year',
    branch: '',
    targetRole: ' ',
    targetCompanies: [],
    skills: [],
    projectsDone: [],
    studyHoursPerDay: 0,
  });

  assert.equal(res.valid, false);
  assert.ok(res.errors.branch);
  assert.ok(res.errors.targetRole);
  assert.ok(res.errors.targetCompanies);
  assert.ok(res.errors.skills);
  assert.ok(res.errors.studyHoursPerDay);
});

test('toggleTaskCompletion toggles task immutably and updates progress summaries', () => {
  const updated = toggleTaskCompletion(DEMO_ROADMAP, 1, 'w1-d1');
  assert.equal(DEMO_ROADMAP[0].tasks[0].completed, false);
  assert.equal(updated[0].tasks[0].completed, true);

  const week1Summary = summarizeWeekProgress(updated[0]);
  assert.equal(week1Summary.completed, 1);
  assert.equal(week1Summary.missed, 6);
  assert.equal(week1Summary.total, 7);
  assert.equal(week1Summary.completedHours, 1.5);

  const overall = computeOverallProgress(updated);
  assert.equal(overall.completedTasks, 1);
  assert.equal(overall.totalTasks, 28);
});

test('applyCheckInPlan replaces target week while keeping other weeks untouched', () => {
  const updated = applyCheckInPlan(
    DEMO_ROADMAP,
    2,
    'Calibrated Week 2',
    'Focus on missed graph tasks',
    [
      {
        id: 'new-1',
        day: 1,
        dayLabel: 'Day 1 · Mon',
        title: 'Graph BFS Review',
        focusArea: 'DSA',
        estimatedHours: 2,
        deliverable: '3 solved problems',
        completed: false,
      },
    ]
  );

  assert.equal(updated[1].theme, 'Calibrated Week 2');
  assert.equal(updated[1].tasks.length, 1);
  assert.equal(updated[0].tasks.length, 7);
});

test('extractFriendlyErrorMessage hides raw JSON and stack traces', () => {
  const jsonErr = new Error('{"error":{"code":503,"message":"Service Unavailable"}}');
  const friendly = extractFriendlyErrorMessage(jsonErr);
  assert.equal(friendly.includes('{'), false);
  assert.equal(friendly.includes('"error"'), false);
  assert.ok(friendly.length > 10);

  const cleanErr = new Error('Please check your target role and retry.');
  assert.equal(extractFriendlyErrorMessage(cleanErr), 'Please check your target role and retry.');
});
