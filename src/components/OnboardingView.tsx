import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Loader2, Plus, RotateCcw, Trash2, UserCheck } from 'lucide-react';
import type { AcademicYear, SkillLevel, SkillRating, StudentProfile } from '../types/prepos.ts';
import { validateStudentProfile } from '../utils/planLogic.ts';

interface OnboardingViewProps {
  profile: StudentProfile;
  onChangeProfile: (updated: StudentProfile) => void;
  onLoadDemo: () => void;
  onSubmit: (profile: StudentProfile) => void;
  isSubmitting: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  hasExistingPlan: boolean;
  onCancelEdit?: () => void;
}

const YEARS: AcademicYear[] = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const COMMON_BRANCHES = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Artificial Intelligence & Data Science',
];

const SUGGESTED_ROLES = [
  'Software Development Engineer (SDE-1)',
  'Backend Engineer',
  'Frontend Engineer',
  'Full-Stack Engineer',
  'ML / Data Engineer',
];

const SUGGESTED_COMPANIES = [
  'Atlassian',
  'Razorpay',
  'Flipkart',
  'Google',
  'Microsoft',
  'Amazon',
  'Swiggy',
  'Zomato',
];

const RATING_LABELS: Record<SkillLevel, string> = {
  1: 'Beginner',
  2: 'Basic',
  3: 'Intermediate',
  4: 'Strong',
  5: 'Interview Ready',
};

export function OnboardingView({
  profile,
  onChangeProfile,
  onLoadDemo,
  onSubmit,
  isSubmitting,
  errorMessage,
  onRetry,
  hasExistingPlan,
  onCancelEdit,
}: OnboardingViewProps) {
  const [companyInput, setCompanyInput] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [projectInput, setProjectInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const errorAlertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (profile.isDemoStudent) {
      setFieldErrors({});
    }
  }, [profile.isDemoStudent]);

  useEffect(() => {
    if (errorMessage && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [errorMessage]);

  const updateField = <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => {
    const keepDemo =
      key === 'isDemoStudent'
        ? Boolean(value)
        : key === 'name'
          ? String(value ?? '').trim() === 'Aarav Sharma' && Boolean(profile.isDemoStudent)
          : Boolean(profile.isDemoStudent);
    const next: StudentProfile = {
      ...profile,
      [key]: value,
      isDemoStudent: keepDemo,
    };
    onChangeProfile(next);
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const addCompany = (companyName: string) => {
    const cleaned = companyName.trim();
    if (!cleaned) return;
    if (profile.targetCompanies.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setCompanyInput('');
      return;
    }
    updateField('targetCompanies', [...profile.targetCompanies, cleaned]);
    setCompanyInput('');
  };

  const removeCompany = (companyName: string) => {
    updateField(
      'targetCompanies',
      profile.targetCompanies.filter((c) => c !== companyName)
    );
  };

  const setSkillRating = (skillName: string, rating: SkillLevel) => {
    const updatedSkills: SkillRating[] = profile.skills.map((s) =>
      s.name === skillName ? { ...s, rating } : s
    );
    updateField('skills', updatedSkills);
  };

  const addSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (profile.skills.some((s) => s.name.toLowerCase() === cleaned.toLowerCase())) {
      setSkillInput('');
      return;
    }
    updateField('skills', [...profile.skills, { name: cleaned, rating: 2 }]);
    setSkillInput('');
  };

  const removeSkill = (skillName: string) => {
    updateField(
      'skills',
      profile.skills.filter((s) => s.name !== skillName)
    );
  };

  const addProject = () => {
    const cleaned = projectInput.trim();
    if (!cleaned) return;
    updateField('projectsDone', [...profile.projectsDone, cleaned]);
    setProjectInput('');
  };

  const removeProject = (index: number) => {
    updateField(
      'projectsDone',
      profile.projectsDone.filter((_, i) => i !== index)
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const validation = validateStudentProfile(profile);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      const fieldOrder = ['year', 'branch', 'studyHoursPerDay', 'targetRole', 'targetCompanies', 'skills'] as const;
      const firstKey = fieldOrder.find((key) => validation.errors[key]) ?? Object.keys(validation.errors)[0];
      if (firstKey) {
        requestAnimationFrame(() => {
          const el = document.getElementById(`field-${firstKey}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const focusTarget = el.querySelector<HTMLElement>('input, select, button');
            focusTarget?.focus({ preventScroll: true });
          }
        });
      }
      return;
    }
    setFieldErrors({});
    onSubmit(profile);
  };

  const handleDemoClick = () => {
    setFieldErrors({});
    onLoadDemo();
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Context Column */}
        <section className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium tracking-wide text-blue-700">
              Your AI placement companion
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Turn your B.Tech semester into a clear product-company roadmap.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-prose">
              PrepOS benchmarks your current skills against real SDE interviews, builds a 4-week plan around your daily study budget, and adapts every Sunday as you check in. No sign-up required.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDemoClick}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 text-sm font-semibold hover:bg-blue-100 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Load demo student</span>
            </button>
            {hasExistingPlan && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="inline-flex items-center min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Return to active plan
              </button>
            )}
          </div>

          {/* Clean architectural summary of what PrepOS generates */}
          <div className="border-t border-slate-200 pt-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">What your CareerOS builds</h2>
            <ol className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">01</span>
                <span>
                  <strong className="font-medium text-slate-900">Skill Gap Audit</strong> — Honest strengths, missing interview pillars, and ranked priorities with reasons.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">02</span>
                <span>
                  <strong className="font-medium text-slate-900">4-Week Daily Roadmap</strong> — Tasks sized to your exact hours per day so you can actually finish them.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">03</span>
                <span>
                  <strong className="font-medium text-slate-900">3 Gap-Closing Projects</strong> — Features, tech stack, and ready-to-use README outlines.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">04</span>
                <span>
                  <strong className="font-medium text-slate-900">Weekly Career Agent</strong> — Reviews done vs missed tasks in local storage and re-plans next week with you.
                </span>
              </li>
            </ol>
          </div>
        </section>

        {/* Right Onboarding Form Column */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8">
          <form onSubmit={handleFormSubmit} noValidate className="space-y-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Student Profile</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Saved locally in your browser · Takes about 60 seconds
                </p>
              </div>
              {profile.isDemoStudent && (
                <span className="text-xs font-medium text-blue-700">
                  Demo profile loaded
                </span>
              )}
            </div>

            {errorMessage && (
              <div
                ref={errorAlertRef}
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-red-900">Could not generate plan</p>
                    <p className="text-sm text-red-800 mt-0.5">{errorMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Name (optional) & Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="student-name" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Name <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  id="student-name"
                  type="text"
                  value={profile.name ?? ''}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div id="field-year">
                <span className="block text-sm font-medium text-slate-900 mb-1.5">
                  B.Tech Year <span className="text-red-600" aria-hidden="true">*</span>
                </span>
                <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="B.Tech Year">
                  {YEARS.map((yr) => {
                    const active = profile.year === yr;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => updateField('year', yr)}
                        aria-pressed={active}
                        className={`min-h-[44px] px-2 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {yr.replace(' Year', '')}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.year && (
                  <p role="alert" className="text-xs text-red-600 mt-1">{fieldErrors.year}</p>
                )}
              </div>
            </div>

            {/* Branch & Study Hours */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div id="field-branch">
                <label htmlFor="student-branch" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Branch <span className="text-red-600" aria-hidden="true">*</span>
                </label>
                <select
                  id="student-branch"
                  value={COMMON_BRANCHES.includes(profile.branch) ? profile.branch : 'Other'}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateField('branch', val === 'Other' ? '' : val);
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {COMMON_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                  <option value="Other">Other branch</option>
                </select>
                {!COMMON_BRANCHES.includes(profile.branch) && (
                  <input
                    type="text"
                    aria-label="Custom engineering branch"
                    value={profile.branch}
                    onChange={(e) => updateField('branch', e.target.value)}
                    placeholder="Enter your branch"
                    className="mt-2 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                )}
                {fieldErrors.branch && (
                  <p role="alert" className="text-xs text-red-600 mt-1">{fieldErrors.branch}</p>
                )}
              </div>

              <div id="field-studyHoursPerDay">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="study-hours" className="text-sm font-medium text-slate-900">
                    Study hours / day <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                    {profile.studyHoursPerDay} hrs/day
                  </span>
                </div>
                <input
                  id="study-hours"
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={profile.studyHoursPerDay}
                  onChange={(e) => updateField('studyHoursPerDay', Number(e.target.value))}
                  className="w-full h-11 accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums -mt-1">
                  <span>0.5h</span>
                  <span>3h</span>
                  <span>6h</span>
                  <span>10h</span>
                </div>
                {fieldErrors.studyHoursPerDay && (
                  <p role="alert" className="text-xs text-red-600 mt-1">{fieldErrors.studyHoursPerDay}</p>
                )}
              </div>
            </div>

            {/* Target Role */}
            <div id="field-targetRole">
              <label htmlFor="target-role" className="block text-sm font-medium text-slate-900 mb-1.5">
                Target Role <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <input
                id="target-role"
                type="text"
                value={profile.targetRole}
                onChange={(e) => updateField('targetRole', e.target.value)}
                placeholder="e.g. Software Development Engineer (SDE-1)"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {SUGGESTED_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => updateField('targetRole', role)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      profile.targetRole === role
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
              {fieldErrors.targetRole && (
                <p role="alert" className="text-xs text-red-600 mt-1">{fieldErrors.targetRole}</p>
              )}
            </div>

            {/* Target Companies */}
            <div id="field-targetCompanies">
              <label htmlFor="company-input" className="block text-sm font-medium text-slate-900 mb-1.5">
                Target Product Companies <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="company-input"
                  type="text"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCompany(companyInput);
                    }
                  }}
                  placeholder="Type a company and press Add"
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={() => addCompany(companyInput)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors shrink-0"
                >
                  Add
                </button>
              </div>

              {/* Selected companies as interactive removable controls */}
              {profile.targetCompanies.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {profile.targetCompanies.map((company) => (
                    <button
                      key={company}
                      type="button"
                      onClick={() => removeCompany(company)}
                      aria-label={`Remove ${company}`}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-md border border-slate-300 bg-slate-50 text-xs font-medium text-slate-800 hover:bg-red-50 hover:border-red-200 hover:text-red-800 transition-colors"
                    >
                      <span>{company}</span>
                      <span aria-hidden="true" className="text-slate-400">×</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-xs text-slate-500 mr-1">Quick add:</span>
                {SUGGESTED_COMPANIES.filter(
                  (c) => !profile.targetCompanies.includes(c)
                ).map((company) => (
                  <button
                    key={company}
                    type="button"
                    onClick={() => addCompany(company)}
                    className="min-h-[30px] px-2.5 py-1 rounded-md text-xs text-slate-600 border border-dashed border-slate-300 hover:border-blue-400 hover:text-blue-700 transition-colors"
                  >
                    + {company}
                  </button>
                ))}
              </div>
              {fieldErrors.targetCompanies && (
                <p role="alert" className="text-xs text-red-600 mt-1">{fieldErrors.targetCompanies}</p>
              )}
            </div>

            {/* Current Skills Rated 1-5 */}
            <div id="field-skills">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-900">
                  Current Skills (Rate 1–5) <span className="text-red-600" aria-hidden="true">*</span>
                </span>
                <span className="text-xs text-slate-500">1 = Beginner · 5 = Interview Ready</span>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {profile.skills.map((skill) => (
                  <div
                    key={skill.name}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-3 bg-white"
                  >
                    <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {skill.name}
                      </span>
                      <span className="text-xs text-slate-500 shrink-0">
                        · {RATING_LABELS[skill.rating]}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-1" role="group" aria-label={`Rate ${skill.name}`}>
                        {([1, 2, 3, 4, 5] as SkillLevel[]).map((level) => {
                          const selected = skill.rating === level;
                          return (
                            <button
                              key={level}
                              type="button"
                              onClick={() => setSkillRating(skill.name, level)}
                              aria-label={`${skill.name} rating ${level} of 5`}
                              aria-pressed={selected}
                              className={`min-h-[38px] min-w-[38px] sm:min-h-[34px] sm:min-w-[34px] rounded-md font-mono text-xs font-semibold tabular-nums border transition-colors ${
                                selected
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {level}
                            </button>
                          );
                        })}
                      </div>
                      {profile.skills.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSkill(skill.name)}
                          aria-label={`Remove skill ${skill.name}`}
                          className="min-h-[38px] min-w-[38px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 mt-2.5">
                <input
                  type="text"
                  aria-label="Add another skill"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Add another skill (e.g. Docker, Python, GraphQL)"
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="inline-flex items-center gap-1 min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Skill</span>
                </button>
              </div>
              {fieldErrors.skills && (
                <p role="alert" className="text-xs text-red-600 mt-1">{fieldErrors.skills}</p>
              )}
            </div>

            {/* Existing Projects Done */}
            <div>
              <label htmlFor="project-input" className="block text-sm font-medium text-slate-900 mb-1.5">
                Projects Done So Far <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="project-input"
                  type="text"
                  value={projectInput}
                  onChange={(e) => setProjectInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addProject();
                    }
                  }}
                  placeholder="e.g. Library Management App (React + Express)"
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={addProject}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors shrink-0"
                >
                  Add
                </button>
              </div>

              {profile.projectsDone.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {profile.projectsDone.map((proj, idx) => (
                    <li
                      key={`${proj}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
                    >
                      <span className="truncate">{proj}</span>
                      <button
                        type="button"
                        onClick={() => removeProject(idx)}
                        aria-label={`Remove project ${proj}`}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Submit CTA */}
            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                No account needed — everything stays saved in your browser.
              </p>
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Building your PrepOS plan...</span>
                  </>
                ) : (
                  <>
                    <span>Build My PrepOS Plan</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
