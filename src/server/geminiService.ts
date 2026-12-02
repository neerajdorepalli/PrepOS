import { GoogleGenAI, Type } from '@google/genai';
import type {
  CheckInProposal,
  DailyTask,
  RecommendedProject,
  SkillGapAnalysis,
  StudentProfile,
  WeekPlan,
} from '../types/prepos.ts';
import { callWithRetryAndFallback } from './geminiRetry.ts';

export interface GeneratedCareerPlanPayload {
  skillGap: SkillGapAnalysis;
  roadmap: WeekPlan[];
  projects: RecommendedProject[];
  modelUsed: string;
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 8) {
    const err = new Error(
      'AI placement service is not configured yet. Please add a valid Gemini API key in Settings > Secrets and try again.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJsonSafely<T>(rawText: string | undefined, fallbackLabel: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(`Received an empty response while generating ${fallbackLabel}. Please retry.`);
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(`Could not read the generated ${fallbackLabel}. Please click Retry.`);
  }
}

export async function generateFullCareerPlan(
  profile: StudentProfile
): Promise<GeneratedCareerPlanPayload> {
  const ai = getGenAIClient();

  const skillList = profile.skills
    .map((s) => `- ${s.name}: ${s.rating}/5`)
    .join('\n');

  const projectsList =
    profile.projectsDone.length > 0
      ? profile.projectsDone.map((p) => `- ${p}`).join('\n')
      : '- None listed yet';

  const prompt = `
Analyze this B.Tech student's placement profile and produce a realistic, actionable CareerOS plan tailored to product-based companies.

Student Profile:
- Name: ${profile.name?.trim() || 'Student'}
- Academic Year: ${profile.year}
- Branch: ${profile.branch}
- Target Role: ${profile.targetRole}
- Target Companies: ${profile.targetCompanies.join(', ')}
- Daily Study Budget: ${profile.studyHoursPerDay} hours/day
- Current Self-Rated Skills (1 = Beginner, 5 = Interview Ready):
${skillList}
- Existing Projects Done:
${projectsList}

Requirements:
1. Skill Gap Analysis:
   - Compare the student's current profile against what product-based companies (${profile.targetCompanies.join(', ')}) actually test for ${profile.targetRole}.
   - Provide 3-4 concrete strengths with an explicit reason for each.
   - Provide 3-4 concrete gaps with an explicit reason for each.
   - Provide 3-5 ranked priorities (rank 1 = highest) with impact ('Critical' | 'High' | 'Medium') and a clear reason for each.
2. 4-Week Plan:
   - Create exactly 4 weeks (weekNumber 1 to 4).
   - Each week must have exactly 7 daily tasks (day 1 to 7, dayLabel like "Day 1 · Mon" ... "Day 7 · Sun").
   - Every daily task's estimatedHours must realistically fit inside the student's ${profile.studyHoursPerDay} hours/day study budget (do not exceed ${profile.studyHoursPerDay} hours on any day).
   - Include specific deliverables (problem counts, endpoints built, core CS notes, mock rounds).
3. 3 Projects that close the biggest gaps:
   - Suggest exactly 3 portfolio-grade projects tailored to close the student's biggest gaps and appeal to ${profile.targetCompanies.join(', ')}.
   - For each project include: gapClosed, whyItMatters, 3-5 concrete features, techStack array, and a practical Markdown readmeOutline.
`.trim();

  const result = await callWithRetryAndFallback({
    execute: async (model, _attemptIndex, signal) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          abortSignal: signal,
          systemInstruction:
            'You are PrepOS, a senior engineering placement mentor for B.Tech students targeting top product-based tech companies. Be specific, practical, and honest about interview expectations.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              skillGap: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  strengths: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        skill: { type: Type.STRING },
                        level: { type: Type.STRING },
                        reason: { type: Type.STRING },
                      },
                      required: ['skill', 'reason'],
                    },
                  },
                  gaps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        skill: { type: Type.STRING },
                        level: { type: Type.STRING },
                        reason: { type: Type.STRING },
                      },
                      required: ['skill', 'reason'],
                    },
                  },
                  priorities: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        rank: { type: Type.INTEGER },
                        priority: { type: Type.STRING },
                        impact: { type: Type.STRING },
                        reason: { type: Type.STRING },
                      },
                      required: ['rank', 'priority', 'impact', 'reason'],
                    },
                  },
                },
                required: ['summary', 'strengths', 'gaps', 'priorities'],
              },
              roadmap: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    weekNumber: { type: Type.INTEGER },
                    theme: { type: Type.STRING },
                    goal: { type: Type.STRING },
                    tasks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          day: { type: Type.INTEGER },
                          dayLabel: { type: Type.STRING },
                          title: { type: Type.STRING },
                          focusArea: { type: Type.STRING },
                          estimatedHours: { type: Type.NUMBER },
                          deliverable: { type: Type.STRING },
                        },
                        required: [
                          'id',
                          'day',
                          'dayLabel',
                          'title',
                          'focusArea',
                          'estimatedHours',
                          'deliverable',
                        ],
                      },
                    },
                  },
                  required: ['weekNumber', 'theme', 'goal', 'tasks'],
                },
              },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    gapClosed: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    features: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    techStack: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    readmeOutline: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'title',
                    'gapClosed',
                    'whyItMatters',
                    'features',
                    'techStack',
                    'readmeOutline',
                  ],
                },
              },
            },
            required: ['skillGap', 'roadmap', 'projects'],
          },
        },
      });

      return parseJsonSafely<{
        skillGap: SkillGapAnalysis;
        roadmap: WeekPlan[];
        projects: RecommendedProject[];
      }>(response.text, 'career plan');
    },
  });

  const normalizedRoadmap: WeekPlan[] = (result.data.roadmap ?? [])
    .slice(0, 4)
    .map((week, wIdx) => {
      const weekNum = week.weekNumber || wIdx + 1;
      const tasks: DailyTask[] = (week.tasks ?? []).slice(0, 7).map((t, dIdx) => ({
        id: t.id || `w${weekNum}-d${dIdx + 1}`,
        day: t.day || dIdx + 1,
        dayLabel: t.dayLabel || `Day ${dIdx + 1}`,
        title: t.title,
        focusArea: t.focusArea || 'Core Prep',
        estimatedHours: Math.min(
          profile.studyHoursPerDay,
          Math.max(0.5, Number(t.estimatedHours) || profile.studyHoursPerDay)
        ),
        deliverable: t.deliverable || 'Completed practice log',
        completed: false,
      }));
      return {
        weekNumber: weekNum,
        theme: week.theme,
        goal: week.goal,
        tasks,
      };
    });

  const normalizedPriorities = (result.data.skillGap?.priorities ?? []).map((p, idx) => ({
    rank: p.rank || idx + 1,
    priority: p.priority,
    impact:
      p.impact === 'Critical' || p.impact === 'High' || p.impact === 'Medium'
        ? p.impact
        : ('High' as const),
    reason: p.reason,
  }));

  return {
    skillGap: {
      summary: result.data.skillGap?.summary ?? '',
      strengths: result.data.skillGap?.strengths ?? [],
      gaps: result.data.skillGap?.gaps ?? [],
      priorities: normalizedPriorities,
    },
    roadmap: normalizedRoadmap,
    projects: (result.data.projects ?? []).slice(0, 3).map((proj, idx) => ({
      ...proj,
      id: proj.id || `proj-${idx + 1}`,
    })),
    modelUsed: result.modelUsed,
  };
}

export interface WeeklyCheckInRequest {
  profile: StudentProfile;
  reviewedWeek: number;
  doneTasks: DailyTask[];
  missedTasks: DailyTask[];
  currentNextWeek: WeekPlan;
  studentNote?: string;
}

export async function generateWeeklyReplan(
  input: WeeklyCheckInRequest
): Promise<{ proposal: CheckInProposal; modelUsed: string }> {
  const ai = getGenAIClient();
  const targetWeek = Math.min(4, input.reviewedWeek + 1);

  const doneText =
    input.doneTasks.length > 0
      ? input.doneTasks
          .map((t) => `- [DONE] ${t.dayLabel}: ${t.title} (${t.focusArea}, ${t.estimatedHours}h)`)
          .join('\n')
      : '- None completed yet';

  const missedText =
    input.missedTasks.length > 0
      ? input.missedTasks
          .map((t) => `- [MISSED] ${t.dayLabel}: ${t.title} (${t.focusArea}, ${t.estimatedHours}h)`)
          .join('\n')
      : '- No missed tasks';

  const nextWeekBaseline = input.currentNextWeek.tasks
    .map((t) => `- ${t.dayLabel}: ${t.title} (${t.estimatedHours}h)`)
    .join('\n');

  const prompt = `
You are running the Career Agent Weekly Check-In for a B.Tech student aiming for ${input.profile.targetRole} at ${input.profile.targetCompanies.join(', ')}.

Daily Study Budget: ${input.profile.studyHoursPerDay} hours/day.
Week ${input.reviewedWeek} Completed Tasks:
${doneText}

Week ${input.reviewedWeek} Missed Tasks:
${missedText}

Student Reflection Note: ${input.studentNote?.trim() || 'No extra note provided.'}

Original Week ${targetWeek} Plan (${input.currentNextWeek.theme}):
${nextWeekBaseline}

Task:
1. Review what was done vs missed.
2. Re-plan Week ${targetWeek} (7 daily tasks, Day 1 to Day 7) so missed high-impact gaps are recovered cleanly without overloading the ${input.profile.studyHoursPerDay} hr/day limit.
3. Explain clearly in 2-4 bullet points what changed and why.
`.trim();

  const result = await callWithRetryAndFallback({
    execute: async (model, _attemptIndex, signal) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          abortSignal: signal,
          systemInstruction:
            'You are PrepOS Career Agent. Adapt the next week realistically based on actual student execution. Never exceed the student daily study hours.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              changesExplanation: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              proposedTheme: { type: Type.STRING },
              proposedGoal: { type: Type.STRING },
              proposedTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    day: { type: Type.INTEGER },
                    dayLabel: { type: Type.STRING },
                    title: { type: Type.STRING },
                    focusArea: { type: Type.STRING },
                    estimatedHours: { type: Type.NUMBER },
                    deliverable: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'day',
                    'dayLabel',
                    'title',
                    'focusArea',
                    'estimatedHours',
                    'deliverable',
                  ],
                },
              },
            },
            required: [
              'summary',
              'changesExplanation',
              'proposedTheme',
              'proposedGoal',
              'proposedTasks',
            ],
          },
        },
      });

      return parseJsonSafely<{
        summary: string;
        changesExplanation: string[];
        proposedTheme: string;
        proposedGoal: string;
        proposedTasks: DailyTask[];
      }>(response.text, 'weekly check-in plan');
    },
  });

  const proposedTasks: DailyTask[] = (result.data.proposedTasks ?? [])
    .slice(0, 7)
    .map((t, idx) => ({
      id: t.id || `w${targetWeek}-replan-${idx + 1}`,
      day: t.day || idx + 1,
      dayLabel: t.dayLabel || `Day ${idx + 1}`,
      title: t.title,
      focusArea: t.focusArea || 'Core Prep',
      estimatedHours: Math.min(
        input.profile.studyHoursPerDay,
        Math.max(0.5, Number(t.estimatedHours) || input.profile.studyHoursPerDay)
      ),
      deliverable: t.deliverable || 'Completed practice deliverable',
      completed: false,
    }));

  return {
    proposal: {
      reviewedWeek: input.reviewedWeek,
      targetWeek,
      summary: result.data.summary,
      changesExplanation: result.data.changesExplanation ?? [],
      proposedTheme: result.data.proposedTheme,
      proposedGoal: result.data.proposedGoal,
      proposedTasks,
      createdAt: new Date().toISOString(),
      status: 'pending',
    },
    modelUsed: result.modelUsed,
  };
}
