import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import type { RecommendedProject, StudentProfile } from '../types/prepos.ts';

interface ProjectsViewProps {
  profile: StudentProfile;
  projects: RecommendedProject[];
}

export function ProjectsView({ profile, projects }: ProjectsViewProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (projects[0]) initial[projects[0].id] = true;
    return initial;
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleReadme = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyReadme = async (id: string, markdown: string) => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      // Clipboard fallback not critical
    }
  };

  return (
    <section aria-labelledby="projects-heading" className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <h1 id="projects-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
          3 Gap-Closing Projects
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          Selected specifically to address the biggest interview gaps in your profile for{' '}
          <span className="font-medium text-slate-900">{profile.targetRole}</span> at{' '}
          {profile.targetCompanies.join(', ')}.
        </p>
      </div>

      <div className="space-y-6">
        {projects.map((project, index) => {
          const isExpanded = Boolean(expandedIds[project.id]);
          const isCopied = copiedId === project.id;

          return (
            <article
              key={project.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    Project 0{index + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-700">
                    Closes gap: {project.gapClosed}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {project.title}
                </h2>

                <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
                  {project.whyItMatters}
                </p>
              </div>

              {/* Tech Stack as clean unboxed typographic metadata */}
              <div className="pt-3 border-t border-slate-100">
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Recommended Tech Stack</h3>
                <p className="font-mono text-xs sm:text-sm text-slate-900">
                  {project.techStack.join(' · ')}
                </p>
              </div>

              {/* Core Features */}
              <div className="pt-3 border-t border-slate-100">
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Core Engineering Features</h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {project.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-blue-600 pt-0.5 tabular-nums">
                        {fIdx + 1}.
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* README Outline Disclosure */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleReadme(project.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        <span>Hide README Outline</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        <span>Show README Outline</span>
                      </>
                    )}
                  </button>

                  {isExpanded && (
                    <button
                      type="button"
                      onClick={() => copyReadme(project.id, project.readmeOutline)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy README</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <pre className="mt-3 p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap">
                    {project.readmeOutline}
                  </pre>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
