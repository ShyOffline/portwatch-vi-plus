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
  const navLinks: { id: ActiveTab; label: string; count?: string }[] = [
    { id: 'race', label: 'Ports' },
    { id: 'estimator', label: 'FPS Estimator' },
    { id: 'compare', label: 'Compare', count: `${compareCount}/3` },
    { id: 'feed', label: 'News & DMCA', count: String(feedCount) },
    { id: 'watchlist', label: 'Watchlist', count: watchlistCount > 0 ? String(watchlistCount) : undefined },
  ]

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="telemetry-glass mx-auto max-w-[1040px] rounded-2xl px-3.5 py-2.5 sm:px-4">
        <div className="flex items-center justify-between gap-3">
          {/* Signature Vice Dusk Monogram Brand */}
          <button
            id="nav-brand-home"
            type="button"
            onClick={() => onSelectTab('race')}
            className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          >
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0A0D16] ring-1 ring-white/[0.14] transition-all group-hover:ring-[#FF3D7F]/60">
              <span className="font-display text-xs font-bold tracking-tight text-white">
                VI<span className="text-[#00F0FF]">+</span>
              </span>
              <span className="absolute right-1 bottom-0 left-1 h-[2px] rounded-full vice-bar-fill opacity-85" />
            </span>
            <div className="whitespace-nowrap">
              <span className="font-display text-[15px] font-bold tracking-tight text-[#F5F8FD]">
                PortWatch <span className="text-[#FF3D7F]">VI</span>
                <span className="text-[#00F0FF]">+</span>
              </span>
            </div>
          </button>

          {/* Centered Floating Glass Nav Pills */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-white/[0.1] text-[#FFFFFF] shadow-inner ring-1 ring-white/[0.12]'
                      : 'text-[#8F9BB3] hover:bg-white/[0.04] hover:text-[#E8EDF5]'
                  }`}
                >
                  {item.id === 'estimator' && (
                    <Gauge
                      className={`h-3.5 w-3.5 ${
                        isActive ? 'text-[#00F0FF]' : 'text-[#6B778F]'
                      }`}
                    />
                  )}
                  <span>{item.label}</span>
                  {item.count && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-telemetry text-[10px] leading-none ${
                        isActive
                          ? 'bg-[#00F0FF]/15 text-[#00F0FF]'
                          : 'bg-white/[0.05] text-[#6B778F]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Controls: Quiet Live Sync + Action Button */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              id="sync-live-data-btn"
              type="button"
              disabled={isSyncing}
              onClick={onSyncNow}
              title="Auto-checks every 2 hours · Click to sync live now"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 font-telemetry text-[11px] text-[#9AA6BE] transition-colors hover:border-[#00F0FF]/40 hover:text-[#E8EDF5] sm:inline-flex"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSyncing
                    ? 'bg-[#FF9E44]'
                    : sourceMode === 'live'
                      ? 'bg-[#10E3B4]'
                      : 'bg-[#00F0FF]'
                }`}
              />
              <span>
                {isSyncing ? 'Syncing…' : formatRelativeTime(syncedAt)}
              </span>
              <RefreshCw className={`h-3 w-3 opacity-70 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>

            <button
              id="open-submit-report-btn"
              type="button"
              onClick={onOpenSubmitModal}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#F5F8FD] px-3.5 py-1.5 text-xs font-semibold text-[#08090E] transition-all hover:bg-[#00F0FF] active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Log run</span>
            </button>
          </div>
        </div>

        {/* Mobile Scrollable Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="mt-2 flex items-center gap-1 overflow-x-auto border-t border-white/[0.06] pt-2 lg:hidden"
        >
          {navLinks.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                id={`mobile-nav-tab-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-white/[0.1] text-white'
                    : 'text-[#8B97AF] hover:text-white'
                }`}
              >
                {item.id === 'estimator' && <Gauge className="h-3 w-3" />}
                {item.id === 'compare' && <GitCompareArrows className="h-3 w-3" />}
                {item.id === 'watchlist' && <Star className="h-3 w-3" />}
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
