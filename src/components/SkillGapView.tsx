import { AlertTriangle, CheckCircle2, ArrowUpRight } from 'lucide-react';
import type { SkillGapAnalysis, StudentProfile } from '../types/prepos.ts';

interface SkillGapViewProps {
  profile: StudentProfile;
  analysis: SkillGapAnalysis;
  onGoToRoadmap: () => void;
}

export function SkillGapView({ profile, analysis, onGoToRoadmap }: SkillGapViewProps) {
  return (
    <section aria-labelledby="skill-gap-heading" className="space-y-6">
      {/* Executive Role Fit Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{profile.year}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.branch}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{profile.studyHoursPerDay} hrs/day</span>
            </div>
            <h1 id="skill-gap-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
              Skill Gap for {profile.targetRole}
            </h1>
            <p className="text-xs text-slate-500">
              Benchmarked for {profile.targetCompanies.join(' · ')}
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToRoadmap}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors shrink-0"
          >
            <span>Open 4-Week Plan</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 pt-4 border-t border-slate-100 text-sm sm:text-base text-slate-700 leading-relaxed max-w-4xl">
          {analysis.summary}
        </p>
      </div>

      {/* Strengths and Gaps 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Strengths */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Strengths</h2>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {analysis.strengths.length} identified
            </span>
          </div>

          {analysis.strengths.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              No baseline strengths were highlighted yet. Update your skill ratings in Edit Profile to refine this view.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 mt-1">
              {analysis.strengths.map((item, idx) => (
                <li key={`${item.skill}-${idx}`} className="py-4 first:pt-3 last:pb-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {item.skill}
                    </h3>
                    {item.level && (
                      <span className="text-xs font-medium text-emerald-700">
                        {item.level}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {item.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Gaps */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Key Skill Gaps</h2>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {analysis.gaps.length} to close
            </span>
          </div>

          {analysis.gaps.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              No major skill gaps detected for your target role.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 mt-1">
              {analysis.gaps.map((item, idx) => (
                <li key={`${item.skill}-${idx}`} className="py-4 first:pt-3 last:pb-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {item.skill}
                    </h3>
                    {item.level && (
                      <span className="text-xs font-medium text-amber-700">
                        {item.level}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {item.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Ranked Priorities */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Ranked Action Priorities</h2>
          <span className="text-xs text-slate-500">Ordered by interview impact</span>
        </div>

        <ol className="divide-y divide-slate-100">
          {analysis.priorities.map((item) => {
            const impactColor =
              item.impact === 'Critical'
                ? 'text-red-700'
                : item.impact === 'High'
                  ? 'text-amber-700'
                  : 'text-slate-600';

            return (
              <li
                key={`${item.rank}-${item.priority}`}
                className="py-4 first:pt-3 last:pb-1 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5"
              >
                <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums shrink-0 pt-0.5">
                  0{item.rank}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {item.priority}
                    </h3>
                    <span className={`text-xs font-semibold ${impactColor}`}>
                      {item.impact} priority
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    {item.reason}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
