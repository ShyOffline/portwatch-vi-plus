import {
  Activity,
  Cpu,
  GitCompareArrows,
  Plus,
  Radio,
  RefreshCw,
  Star,
} from 'lucide-react'
import type { ActiveTab } from '../types/telemetry'

interface NavbarProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  compareCount: number
  watchlistCount: number
  feedCount: number
  sourceMode: 'live' | 'snapshot'
  isSyncing: boolean
  onSyncNow: () => void
  onOpenSubmitModal: () => void
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Activity }[] = [
  { id: 'race', label: 'The Race', icon: Activity },
  { id: 'estimator', label: 'FPS Estimator', icon: Cpu },
  { id: 'compare', label: 'Compare', icon: GitCompareArrows },
  { id: 'feed', label: 'Change Feed', icon: Radio },
  { id: 'watchlist', label: 'Watchlist', icon: Star },
]

export function Navbar({
  activeTab,
  onSelectTab,
  compareCount,
  watchlistCount,
  feedCount,
  sourceMode,
  isSyncing,
  onSyncNow,
  onOpenSubmitModal,
}: NavbarProps) {
  const getBadge = (id: ActiveTab): string | null => {
    if (id === 'compare') return `${compareCount}/3`
    if (id === 'watchlist' && watchlistCount > 0) return String(watchlistCount)
    if (id === 'feed') return String(feedCount)
    return null
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0A0B0F]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          id="nav-brand-home"
          type="button"
          onClick={() => onSelectTab('race')}
          className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-[#12151E] shadow-inner transition-colors group-hover:border-[#00F0FF]/40">
            <span className="font-display text-sm font-bold tracking-tight text-white">
              VI<span className="text-[#00F0FF]">+</span>
            </span>
          </div>
          <div className="whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight text-[#F1F5FB]">
                PortWatch VI<span className="text-[#00F0FF]">+</span>
              </span>
              <span className="hidden rounded border border-white/[0.08] bg-[#151926] px-1.5 py-0.5 font-telemetry text-[10px] font-medium uppercase tracking-wider text-[#94A0B8] 2xl:inline-block">
                LIVE LAB
              </span>
            </div>
            <p className="hidden text-[11px] text-[#7D89A1] sm:block">
              GTA VI PC Port Telemetry
            </p>
          </div>
        </button>

        {/* Desktop Nav Tabs */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            const badge = getBadge(item.id)
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white/[0.06] text-[#F1F5FB]'
                    : 'text-[#8B97AF] hover:bg-white/[0.03] hover:text-[#D5DFEF]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive ? 'text-[#00F0FF]' : 'text-[#6A768F]'
                  }`}
                />
                <span>{item.label}</span>
                {badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-telemetry text-[10px] leading-none ${
                      isActive
                        ? 'bg-[#00F0FF]/15 text-[#00F0FF]'
                        : 'bg-white/[0.06] text-[#8B97AF]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
                {isActive && (
                  <span className="absolute right-3 bottom-0 left-3 h-[2px] rounded-full bg-[#00F0FF]" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Right Actions: Live Sync + Submit Report */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            id="sync-live-data-btn"
            type="button"
            disabled={isSyncing}
            onClick={onSyncNow}
            title="Fetch live PortWatch VI + GitHub repository telemetry"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131722] px-2.5 py-2 font-telemetry text-[11px] font-medium text-[#C4CFE2] transition-colors hover:border-[#00F0FF]/40 hover:text-[#00F0FF] disabled:opacity-60"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isSyncing
                  ? 'bg-[#F59E0B]'
                  : sourceMode === 'live'
                    ? 'bg-[#10B981]'
                    : 'bg-[#00F0FF]'
              }`}
            />
            <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin text-[#00F0FF]' : ''}`} />
            <span className="hidden sm:inline">
              {isSyncing ? 'Syncing…' : sourceMode === 'live' ? 'Live Sync' : 'Sync Live'}
            </span>
          </button>

          <button
            id="open-submit-report-btn"
            type="button"
            onClick={onOpenSubmitModal}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00F0FF] px-3 py-2 text-xs font-semibold text-[#0A0B0F] transition-all hover:bg-[#3AF4FF] active:scale-[0.98] sm:px-3.5 sm:text-[13px]"
          >
            <Plus className="h-4 w-4 shrink-0 stroke-[2.5]" />
            <span>Submit Lab Report</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Scrollable Nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.06] px-4 py-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          const badge = getBadge(item.id)
          return (
            <button
              key={item.id}
              id={`mobile-nav-tab-${item.id}`}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#00F0FF]/12 text-[#00F0FF] ring-1 ring-[#00F0FF]/30'
                  : 'text-[#8B97AF] hover:bg-white/[0.04] hover:text-[#E8EDF5]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {badge && (
                <span className="font-telemetry text-[10px] opacity-80">
                  ({badge})
                </span>
              )}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
