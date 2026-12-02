import { Bot, CalendarCheck2, FolderGit2, Layers } from 'lucide-react';

export type WorkspaceTab = 'skill-gap' | 'roadmap' | 'projects' | 'agent';

interface TopNavProps {
  hasPlan: boolean;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onPrimaryAction: () => void;
  onBrandClick: () => void;
  isEditingProfile: boolean;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; mobileLabel: string; icon: typeof Layers }> = [
  { id: 'skill-gap', label: 'Skill Gap', mobileLabel: 'Skills', icon: Layers },
  { id: 'roadmap', label: '4-Week Plan', mobileLabel: 'Roadmap', icon: CalendarCheck2 },
  { id: 'projects', label: 'Projects', mobileLabel: 'Projects', icon: FolderGit2 },
  { id: 'agent', label: 'Career Agent', mobileLabel: 'Agent', icon: Bot },
];

export function TopNav({
  hasPlan,
  activeTab,
  onSelectTab,
  onPrimaryAction,
  onBrandClick,
  isEditingProfile,
}: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-12 md:h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={onBrandClick}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            PrepOS
          </button>

          {/* Zone 2: 4 concise single-line navigation links */}
          {hasPlan && !isEditingProfile ? (
            <nav
              aria-label="Workspace sections"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'border-blue-600 text-slate-900 font-semibold'
                        : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="hidden md:block" />
          )}

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[36px] md:min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {hasPlan && !isEditingProfile ? 'Edit Profile' : hasPlan ? 'Back to Plan' : 'Load demo student'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar — stays within 15% combined sticky height cap */}
      {hasPlan && !isEditingProfile && (
        <nav
          aria-label="Mobile workspace navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-4 h-14">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                    isActive ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
