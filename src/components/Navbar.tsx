import {
  Gauge,
  GitCompareArrows,
  Plus,
  RefreshCw,
  Star,
} from 'lucide-react'
import { formatRelativeTime } from '../services/portwatchAdapter'
import type { ActiveTab } from '../types/telemetry'

interface NavbarProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  compareCount: number
  watchlistCount: number
  feedCount: number
  syncedAt: string
  sourceMode: 'live' | 'snapshot'
  isSyncing: boolean
  onSyncNow: () => void
  onOpenSubmitModal: () => void
}

export function Navbar({
  activeTab,
  onSelectTab,
  compareCount,
  watchlistCount,
  feedCount,
  syncedAt,
  sourceMode,
  isSyncing,
  onSyncNow,
  onOpenSubmitModal,
}: NavbarProps) {
  const navLinks: { id: ActiveTab; label: string; pill?: boolean; count?: string }[] = [
    { id: 'race', label: 'Race' },
    { id: 'feed', label: 'News & Feed', count: String(feedCount) },
    { id: 'compare', label: 'Compare', count: `${compareCount}/3` },
    { id: 'watchlist', label: 'Watchlist', count: watchlistCount > 0 ? String(watchlistCount) : undefined },
    { id: 'estimator', label: 'FPS estimator', pill: true },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#090B10]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          id="nav-brand-home"
          type="button"
          onClick={() => onSelectTab('race')}
          className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#00E5FF]/40 bg-[#111521] font-display text-[11px] font-bold text-white">
            VI<span className="text-[#00E5FF]">+</span>
          </span>
          <span className="whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-[#F1F5FB]">
            PortWatch <span className="text-[#00E5FF]">VI+</span>
          </span>
        </button>

        {/* Clean Center Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => {
            const isActive = activeTab === item.id
            if (item.pill) {
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`ml-1.5 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-[#10E3B4]/60 bg-[#10E3B4]/14 text-[#10E3B4]'
                      : 'border-[#10E3B4]/30 bg-[#10E3B4]/[0.06] text-[#8CECD7] hover:border-[#10E3B4]/55 hover:text-[#10E3B4]'
                  }`}
                >
                  <Gauge className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              )
            }
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#F5F8FD]'
                    : 'text-[#8B97AF] hover:text-[#E2E9F5]'
                }`}
              >
                <span>{item.label}</span>
                {item.count && (
                  <span
                    className={`font-telemetry text-[10px] ${
                      isActive ? 'text-[#00E5FF]' : 'text-[#626E87]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {isActive && (
                  <span className="absolute right-3 -bottom-[13px] left-3 h-[2px] rounded-full bg-[#00E5FF]" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Right Actions: Quiet Live Indicator + Submit */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            id="sync-live-data-btn"
            type="button"
            disabled={isSyncing}
            onClick={onSyncNow}
            title="Refresh live data from 4lwayz/portwatch-vi & GitHub API"
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 font-telemetry text-[11px] text-[#8B97AF] transition-colors hover:bg-white/[0.04] hover:text-[#E8EDF5] sm:inline-flex"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSyncing
                  ? 'bg-[#F59E0B]'
                  : sourceMode === 'live'
                    ? 'bg-[#10E3B4]'
                    : 'bg-[#00E5FF]'
              }`}
            />
            <span>
              {isSyncing ? 'Syncing…' : `Updated ${formatRelativeTime(syncedAt)}`}
            </span>
            <RefreshCw className={`h-3 w-3 opacity-70 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>

          <button
            id="open-submit-report-btn"
            type="button"
            onClick={onOpenSubmitModal}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#00E5FF] px-3.5 py-1.5 text-xs font-semibold text-[#090B10] transition-all hover:bg-[#3CEEFF] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Submit report</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.05] px-4 py-2 lg:hidden"
      >
        {navLinks.map((item) => {
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              id={`mobile-nav-tab-${item.id}`}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#00E5FF]/15 text-[#00E5FF]'
                  : 'text-[#8B97AF] hover:text-white'
              }`}
            >
              {item.id === 'estimator' && <Gauge className="h-3 w-3" />}
              {item.id === 'compare' && <GitCompareArrows className="h-3 w-3" />}
              {item.id === 'watchlist' && <Star className="h-3 w-3" />}
              <span>{item.label}</span>
              {item.count && (
                <span className="font-telemetry text-[10px] opacity-75">
                  ({item.count})
                </span>
              )}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
