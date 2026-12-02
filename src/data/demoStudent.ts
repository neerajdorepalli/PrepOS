import type {
  CheckInProposal,
  DailyTask,
  RecommendedProject,
  SkillGapAnalysis,
  StudentProfile,
  WeekPlan,
} from '../types/prepos.ts';

export const DEMO_STUDENT_PROFILE: StudentProfile = {
  name: 'Aarav Sharma',
  year: '3rd Year',
  branch: 'Computer Science & Engineering',
  targetRole: 'Software Development Engineer (SDE-1)',
  targetCompanies: ['Atlassian', 'Razorpay', 'Flipkart', 'Swiggy'],
  skills: [
    { name: 'DSA & Problem Solving', rating: 3 },
    { name: 'TypeScript / JavaScript', rating: 4 },
    { name: 'React & Frontend', rating: 3 },
    { name: 'Node.js & Backend APIs', rating: 2 },
    { name: 'SQL & Databases', rating: 2 },
    { name: 'System Design (LLD / HLD)', rating: 1 },
    { name: 'CS Fundamentals (OS, DBMS, CN)', rating: 2 },
    { name: 'Git & Automated Testing', rating: 3 },
  ],
  projectsDone: [
    'Campus Fest Registration Portal (HTML, CSS, PHP, basic MySQL)',
    'Personal Habit Tracker (React + localStorage)',
  ],
  studyHoursPerDay: 3,
  isDemoStudent: true,
};

export const DEMO_SKILL_GAP: SkillGapAnalysis = {
  summary:
    'Strong frontend and JavaScript foundation for 3rd year, but backend depth, relational data modeling, and low-level system design need focused work to clear SDE-1 loops at Atlassian, Razorpay, and Flipkart.',
  strengths: [
    {
      skill: 'TypeScript & React Execution',
      level: 'Rated 4/5 & 3/5',
      reason:
        'You already build interactive UI state cleanly; this gives you an advantage on full-stack product assignments and machine coding rounds.',
    },
    {
      skill: 'Consistent DSA Baseline',
      level: 'Rated 3/5',
      reason:
        'Intermediate comfort with arrays, strings, and basic trees means you can transition directly into timed medium-level graph and DP interview patterns.',
    },
    {
      skill: 'Git Workflow Familiarity',
      level: 'Rated 3/5',
      reason:
        'Version control discipline lets you ship clean, documented portfolio repositories with proper commit history and pull-request structure.',
    },
  ],
  gaps: [
    {
      skill: 'System Design & Object-Oriented LLD',
      level: 'Rated 1/5',
      reason:
        'Companies like Flipkart and Atlassian test machine-coding and clean extensible class design even for intern/SDE-1 candidates.',
    },
    {
      skill: 'Backend Architecture & SQL Query Optimization',
      level: 'Rated 2/5',
      reason:
        'Your past projects rely on basic PHP or localStorage. Product fintech and commerce teams expect idempotent REST APIs, indexing, transactions, and caching.',
    },
    {
      skill: 'Core CS Fundamentals (OS, DBMS, CN)',
      level: 'Rated 2/5',
      reason:
        'Online assessments and technical interviews frequently probe indexing B-trees, concurrency/locks, TCP vs HTTP/2, and virtual memory.',
    },
  ],
  priorities: [
    {
      rank: 1,
      priority: 'Production Backend + SQL Mastery',
      impact: 'Critical',
      reason:
        'Closing the 2/5 backend and SQL gap unlocks realistic full-stack projects and answers 60% of project deep-dive interview questions.',
    },
    {
      rank: 2,
      priority: 'Pattern-Based Medium DSA (Graphs, Trees, DP)',
      impact: 'Critical',
      reason:
        'Moving from 3/5 to 4/5 in timed 45-minute problem solving is required to pass initial online coding screens at your target companies.',
    },
    {
      rank: 3,
      priority: 'Low-Level Design & Machine Coding',
      impact: 'High',
      reason:
        'Practicing SOLID principles and clean modular code bridges your 1/5 system design rating without overwhelming your 3 hr/day schedule.',
    },
    {
      rank: 4,
      priority: 'Targeted OS & DBMS Revision',
      impact: 'Medium',
      reason:
        'Short daily core-CS blocks ensure you do not lose easy marks on MCQs and rapid-fire technical rounds.',
    },
  ],
};

export const DEMO_ROADMAP: WeekPlan[] = [
  {
    weekNumber: 1,
    theme: 'DSA Core Patterns & Backend Foundations',
    goal: 'Lock in sliding window / binary search speed and ship an authenticated PostgreSQL REST service.',
    tasks: [
      {
        id: 'w1-d1',
        day: 1,
        dayLabel: 'Day 1 · Mon',
        title: 'Two Pointers & Sliding Window Drill (3 timed mediums)',
        focusArea: 'DSA',
        estimatedHours: 1.5,
        deliverable: '3 solved problems with written time/space complexity notes',
        completed: false,
      },
      {
        id: 'w1-d2',
        day: 2,
        dayLabel: 'Day 2 · Tue',
        title: 'Relational Schema Design & Indexing Basics',
        focusArea: 'SQL & Databases',
        estimatedHours: 1.5,
        deliverable: 'ER diagram + normalized SQL schema with composite indexes',
        completed: false,
      },
      {
        id: 'w1-d3',
        day: 3,
        dayLabel: 'Day 3 · Wed',
        title: 'Binary Search on Answer + Express Error Handling',
        focusArea: 'DSA & Backend',
        estimatedHours: 3,
        deliverable: '2 binary search mediums + REST API with Zod validation',
        completed: false,
      },
      {
        id: 'w1-d4',
        day: 4,
        dayLabel: 'Day 4 · Thu',
        title: 'Trees BFS/DFS + DBMS ACID & Isolation Levels',
        focusArea: 'DSA & Core CS',
        estimatedHours: 3,
        deliverable: '4 tree traversals + 1-page transaction isolation cheat sheet',
        completed: false,
      },
      {
        id: 'w1-d5',
        day: 5,
        dayLabel: 'Day 5 · Fri',
        title: 'Build Rate-Limited API Endpoint with Redis/Memory Store',
        focusArea: 'Backend',
        estimatedHours: 3,
        deliverable: 'Working token-bucket middleware + unit tests',
        completed: false,
      },
      {
        id: 'w1-d6',
        day: 6,
        dayLabel: 'Day 6 · Sat',
        title: '90-Min Mock OA + Project 1 Scaffold',
        focusArea: 'Assessment & Project',
        estimatedHours: 3,
        deliverable: 'Mock OA review log + Project 1 repo initialized',
        completed: false,
      },
      {
        id: 'w1-d7',
        day: 7,
        dayLabel: 'Day 7 · Sun',
        title: 'Weekly Review, Upsolve Missed OA Questions & Check-in',
        focusArea: 'Review',
        estimatedHours: 2,
        deliverable: 'Re-solved 2 tricky problems + Career Agent weekly check-in',
        completed: false,
      },
    ],
  },
  {
    weekNumber: 2,
    theme: 'Graphs, Transactions & Project 1 Core',
    goal: 'Master graph BFS/Dijkstra patterns and implement idempotent payment/order state machines.',
    tasks: [
      {
        id: 'w2-d1',
        day: 1,
        dayLabel: 'Day 1 · Mon',
        title: 'Graph Representations, BFS Shortest Path & Cycle Detection',
        focusArea: 'DSA',
        estimatedHours: 1.5,
        deliverable: '3 graph mediums solved without hints',
        completed: false,
      },
      {
        id: 'w2-d2',
        day: 2,
        dayLabel: 'Day 2 · Tue',
        title: 'Idempotency Keys & Database Transactions in Node/TS',
        focusArea: 'Backend',
        estimatedHours: 1.5,
        deliverable: 'Atomic ledger transfer endpoint with rollback tests',
        completed: false,
      },
      {
        id: 'w2-d3',
        day: 3,
        dayLabel: 'Day 3 · Wed',
        title: 'Topological Sort & OS Processes/Threads/Deadlocks',
        focusArea: 'DSA & Core CS',
        estimatedHours: 3,
        deliverable: 'Course Schedule variants + OS concurrency notes',
        completed: false,
      },
      {
        id: 'w2-d4',
        day: 4,
        dayLabel: 'Day 4 · Thu',
        title: 'LLD Machine Coding: Splitwise / Expense Ledger Classes',
        focusArea: 'System Design',
        estimatedHours: 3,
        deliverable: 'Clean TypeScript interfaces & strategy pattern implementation',
        completed: false,
      },
      {
        id: 'w2-d5',
        day: 5,
        dayLabel: 'Day 5 · Fri',
        title: 'Project 1 Frontend + Webhook Retry Simulator',
        focusArea: 'Project',
        estimatedHours: 3,
        deliverable: 'End-to-end transaction dashboard connected to API',
        completed: false,
      },
      {
        id: 'w2-d6',
        day: 6,
        dayLabel: 'Day 6 · Sat',
        title: 'Dijkstra & Union-Find + Integration Tests',
        focusArea: 'DSA & Testing',
        estimatedHours: 3,
        deliverable: '2 shortest-path problems + API integration test suite',
        completed: false,
      },
      {
        id: 'w2-d7',
        day: 7,
        dayLabel: 'Day 7 · Sun',
        title: 'Ship Project 1 v1 README & Weekly Check-in',
        focusArea: 'Review',
        estimatedHours: 2,
        deliverable: 'Architecture diagram in README + Week 2 check-in',
        completed: false,
      },
    ],
  },
  {
    weekNumber: 3,
    theme: 'Dynamic Programming, Caching & Machine Coding',
    goal: 'Demystify 1D/2D DP transitions and practice 60-minute LLD machine coding under pressure.',
    tasks: [
      {
        id: 'w3-d1',
        day: 1,
        dayLabel: 'Day 1 · Mon',
        title: '1D DP (House Robber, Coin Change, LIS)',
        focusArea: 'DSA',
        estimatedHours: 1.5,
        deliverable: '3 DP problems written both memoized and tabulated',
        completed: false,
      },
      {
        id: 'w3-d2',
        day: 2,
        dayLabel: 'Day 2 · Tue',
        title: 'Caching Strategies (Cache-Aside, TTL, Eviction)',
        focusArea: 'System Design',
        estimatedHours: 1.5,
        deliverable: 'LRU cache implementation + cache invalidation trade-off doc',
        completed: false,
      },
      {
        id: 'w3-d3',
        day: 3,
        dayLabel: 'Day 3 · Wed',
        title: '2D Grid DP & Computer Networks (HTTP/2, TLS, DNS)',
        focusArea: 'DSA & Core CS',
        estimatedHours: 3,
        deliverable: '3 grid/string DP mediums + request lifecycle walkthrough',
        completed: false,
      },
      {
        id: 'w3-d4',
        day: 4,
        dayLabel: 'Day 4 · Thu',
        title: 'Project 2: Distributed Rate Limiter & Analytics Dashboard',
        focusArea: 'Project',
        estimatedHours: 3,
        deliverable: 'Sliding-window log + token bucket engine with live metrics',
        completed: false,
      },
      {
        id: 'w3-d5',
        day: 5,
        dayLabel: 'Day 5 · Fri',
        title: 'Machine Coding Practice: In-Memory Key-Value Store with TTL',
        focusArea: 'LLD',
        estimatedHours: 3,
        deliverable: 'Timed 60-min build + unit test coverage',
        completed: false,
      },
      {
        id: 'w3-d6',
        day: 6,
        dayLabel: 'Day 6 · Sat',
        title: 'SQL Window Functions, Joins & Query Plan Analysis',
        focusArea: 'SQL & Databases',
        estimatedHours: 3,
        deliverable: 'EXPLAIN ANALYZE before/after benchmark on 100k rows',
        completed: false,
      },
      {
        id: 'w3-d7',
        day: 7,
        dayLabel: 'Day 7 · Sun',
        title: 'Timed Mock Interview #1 + Check-in',
        focusArea: 'Review',
        estimatedHours: 2,
        deliverable: 'Self-scored rubric + Week 3 check-in',
        completed: false,
      },
    ],
  },
  {
    weekNumber: 4,
    theme: 'Company-Specific Mock Loops & Portfolio Polish',
    goal: 'Simulate Atlassian/Razorpay interviews, harden project benchmarks, and sharpen behavioral stories.',
    tasks: [
      {
        id: 'w4-d1',
        day: 1,
        dayLabel: 'Day 1 · Mon',
        title: 'Company-Tagged DSA Set (Atlassian/Flipkart Mix)',
        focusArea: 'DSA',
        estimatedHours: 1.5,
        deliverable: '3 mixed mediums solved in 50 mins total',
        completed: false,
      },
      {
        id: 'w4-d2',
        day: 2,
        dayLabel: 'Day 2 · Tue',
        title: 'Project 3: Collaborative Issue Queue & SLA Tracker',
        focusArea: 'Project',
        estimatedHours: 1.5,
        deliverable: 'Core state transitions + role-safe API endpoints',
        completed: false,
      },
      {
        id: 'w4-d3',
        day: 3,
        dayLabel: 'Day 3 · Wed',
        title: 'HLD Fundamentals: URL Shortener & Notification Pipeline',
        focusArea: 'System Design',
        estimatedHours: 3,
        deliverable: '2 capacity estimates + bottleneck analysis notes',
        completed: false,
      },
      {
        id: 'w4-d4',
        day: 4,
        dayLabel: 'Day 4 · Thu',
        title: 'STAR Behavioral Stories & Project Deep-Dive Defense',
        focusArea: 'Interview Prep',
        estimatedHours: 3,
        deliverable: '5 crisp STAR stories + trade-off answers for all 3 projects',
        completed: false,
      },
      {
        id: 'w4-d5',
        day: 5,
        dayLabel: 'Day 5 · Fri',
        title: 'Full Mock Loop (DSA + LLD + CS Core)',
        focusArea: 'Mock Interview',
        estimatedHours: 3,
        deliverable: 'Recorded dry-run + gap checklist',
        completed: false,
      },
      {
        id: 'w4-d6',
        day: 6,
        dayLabel: 'Day 6 · Sat',
        title: 'Polish Deployed Demos, Benchmarks & GitHub READMEs',
        focusArea: 'Portfolio',
        estimatedHours: 3,
        deliverable: 'Live demo links + clean architecture diagrams on GitHub',
        completed: false,
      },
      {
        id: 'w4-d7',
        day: 7,
        dayLabel: 'Day 7 · Sun',
        title: 'Final Readiness Audit & Application Sprint',
        focusArea: 'Applications',
        estimatedHours: 2,
        deliverable: 'Tailored resume + 10 targeted referrals/applications',
        completed: false,
      },
    ],
  },
];

export const DEMO_PROJECTS: RecommendedProject[] = [
  {
    id: 'proj-1',
    title: 'IdemPay — Idempotent Ledger & Webhook Retry Engine',
    gapClosed: 'Backend Architecture & SQL Transactions',
    whyItMatters:
      'Directly addresses your 2/5 backend and SQL ratings while demonstrating fintech reliability patterns prized by Razorpay and Flipkart.',
    features: [
      'Idempotency-Key middleware preventing duplicate charges under network retries',
      'Double-entry ledger using serializable SQL transactions and row-level locking',
      'Exponential-backoff webhook delivery worker with dead-letter queue inspector',
      'React transaction timeline showing request trace IDs and SQL lock timings',
    ],
    techStack: ['TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'React', 'Vitest'],
    readmeOutline: `# IdemPay — Idempotent Ledger & Webhook Engine

## Problem
Network timeouts cause payment clients to retry POST requests, risking double-debits without strict idempotency and ACID ledger guards.

## Architecture
- Client -> Express Idempotency Middleware -> PostgreSQL Serializable Transaction -> Outbox Worker
- Concurrency test harness simulating 50 parallel duplicate requests

## Key Engineering Decisions
1. Composite unique key (merchant_id, idempotency_key) with response snapshot caching
2. Double-entry debit/credit invariants enforced via database check constraints
3. Exponential backoff (2s, 4s, 8s) with dead-letter replay UI

## Benchmarks & Local Setup
- Zero duplicate ledger entries across 500 concurrent chaos requests
- \`npm install && npm run test && npm run dev\``,
  },
  {
    id: 'proj-2',
    title: 'ThrottleGuard — Configurable API Rate Limiter & Rule Engine',
    gapClosed: 'Low-Level System Design & Caching',
    whyItMatters:
      'Closes your 1/5 System Design gap with an extensible Strategy-pattern LLD codebase and real-time telemetry.',
    features: [
      'Pluggable Token Bucket and Sliding Window Log algorithms behind a clean Strategy interface',
      'Per-route & per-tenant quota rules with hot-reload configuration',
      'Load simulator firing burst traffic to visualize allow/deny latency percentiles',
      'Comprehensive unit tests covering clock skew, burst refills, and memory eviction',
    ],
    techStack: ['TypeScript', 'Node.js', 'Redis / In-Memory Store', 'React', 'Recharts'],
    readmeOutline: `# ThrottleGuard — Modular API Rate Limiter

## Problem
Backend APIs face noisy-neighbor bursts and scraping traffic that degrade tail latency without granular rate limiting.

## Low-Level Design
- \`RateLimiterStrategy\` interface with \`TokenBucketLimiter\` and \`SlidingWindowLimiter\`
- Pluggable storage adapter (\`MemoryAdapter\`, \`RedisAdapter\`)

## Verification
- Unit tests for boundary timestamps and burst capacity
- Built-in traffic generator comparing p95 latency with and without throttling`,
  },
  {
    id: 'proj-3',
    title: 'SprintFlow — Engineering Issue Triage & SLA Tracker',
    gapClosed: 'SQL Indexing, Role Modeling & Product Craft',
    whyItMatters:
      'Tailored for Atlassian and Swiggy engineering teams: combines clean React state with complex SQL filtering, indexing benchmarks, and audit trails.',
    features: [
      'Multi-filter issue queue with cursor-based pagination and composite SQL index benchmarks',
      'Automated SLA breach countdown and priority escalation rules',
      'Immutable activity audit log tracking every status and assignee transition',
      'Keyboard-first command palette and optimistic UI updates',
    ],
    techStack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Playwright'],
    readmeOutline: `# SprintFlow — Issue Triage & SLA Tracker

## Problem
Growing product teams lose track of high-severity bugs when issue queues rely on slow offset pagination and lack SLA visibility.

## Database & Query Optimization
- Cursor pagination vs OFFSET benchmark on 100k seeded issues
- Partial composite index on \`(status, priority, created_at DESC)\`

## Running Locally
- Seed script + EXPLAIN ANALYZE comparison documented in \`/docs/benchmarks.md\``,
  },
];

export function createDemoFallbackCheckIn(
  reviewedWeek: number,
  doneTasks: DailyTask[],
  missedTasks: DailyTask[],
  studyHoursPerDay: number
): CheckInProposal {
  const targetWeek = Math.min(4, reviewedWeek + 1);
  const carryOver = missedTasks.slice(0, 2);

  const explanations: string[] = [
    `Reviewed ${doneTasks.length} completed and ${missedTasks.length} missed tasks from Week ${reviewedWeek}.`,
    carryOver.length > 0
      ? `Carried forward ${carryOver.length} high-priority missed topic(s) into early Week ${targetWeek} with lighter 1.5h blocks so you don't burn out.`
      : `All Week ${reviewedWeek} tasks were completed — increased Week ${targetWeek} focus on timed mock coding and project depth.`,
    `Balanced daily workload to fit your ${studyHoursPerDay} hr/day budget with a lighter buffer day on Sunday.`,
  ];

  const baseTasks: DailyTask[] = [
    ...(carryOver.length > 0
      ? carryOver.map((task, idx) => ({
          ...task,
          id: `w${targetWeek}-carry-${idx + 1}`,
          day: idx + 1,
          dayLabel: `Day ${idx + 1} · ${idx === 0 ? 'Mon' : 'Tue'}`,
          title: `Catch-up: ${task.title}`,
          estimatedHours: Math.min(studyHoursPerDay, Math.max(1, Number((studyHoursPerDay * 0.6).toFixed(1)))),
          completed: false,
        }))
      : [
          {
            id: `w${targetWeek}-d1`,
            day: 1,
            dayLabel: 'Day 1 · Mon',
            title: 'Timed Graph & Tree Mediums (2 problems)',
            focusArea: 'DSA',
            estimatedHours: Math.min(studyHoursPerDay, 1.5),
            deliverable: '2 optimal solutions with complexity notes',
            completed: false,
          },
          {
            id: `w${targetWeek}-d2`,
            day: 2,
            dayLabel: 'Day 2 · Tue',
            title: 'SQL Indexing & Transaction Isolation Lab',
            focusArea: 'SQL & Databases',
            estimatedHours: Math.min(studyHoursPerDay, 1.5),
            deliverable: 'Benchmarked query plan improvements',
            completed: false,
          },
        ]),
    {
      id: `w${targetWeek}-d3`,
      day: 3,
      dayLabel: 'Day 3 · Wed',
      title: 'LLD Machine Coding: Extensible Notification Dispatcher',
      focusArea: 'System Design',
      estimatedHours: studyHoursPerDay,
      deliverable: 'Clean modular TypeScript classes + unit tests',
      completed: false,
    },
    {
      id: `w${targetWeek}-d4`,
      day: 4,
      dayLabel: 'Day 4 · Thu',
      title: 'Portfolio Project Core Endpoint + Integration Tests',
      focusArea: 'Project',
      estimatedHours: studyHoursPerDay,
      deliverable: 'Working API route with error & retry coverage',
      completed: false,
    },
    {
      id: `w${targetWeek}-d5`,
      day: 5,
      dayLabel: 'Day 5 · Fri',
      title: 'OS Concurrency & DBMS Indexing Rapid Revision',
      focusArea: 'Core CS',
      estimatedHours: Math.min(studyHoursPerDay, 2),
      deliverable: '15 interview Q&As answered aloud',
      completed: false,
    },
    {
      id: `w${targetWeek}-d6`,
      day: 6,
      dayLabel: 'Day 6 · Sat',
      title: '90-Min Company-Style Online Assessment Simulation',
      focusArea: 'Mock OA',
      estimatedHours: studyHoursPerDay,
      deliverable: 'Full post-mortem of edge cases missed',
      completed: false,
    },
    {
      id: `w${targetWeek}-d7`,
      day: 7,
      dayLabel: 'Day 7 · Sun',
      title: 'Light Upsolving & Next Weekly Check-in',
      focusArea: 'Review',
      estimatedHours: Math.max(1, Math.min(studyHoursPerDay, 1.5)),
      deliverable: 'Updated progress log & next week calibration',
      completed: false,
    },
  ];

  return {
    reviewedWeek,
    targetWeek,
    summary: `Adaptive Week ${targetWeek} calibration based on your Week ${reviewedWeek} completion (${doneTasks.length}/${doneTasks.length + missedTasks.length} tasks done).`,
    changesExplanation: explanations,
    proposedTheme: `Calibrated Week ${targetWeek}: Recovery & Core Interview Depth`,
    proposedGoal:
      carryOver.length > 0
        ? `Close carried-over gaps from Week ${reviewedWeek} first, then lock in timed LLD and project implementation.`
        : `Accelerate into timed company-style problem solving and production project testing.`,
    proposedTasks: baseTasks,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
}
