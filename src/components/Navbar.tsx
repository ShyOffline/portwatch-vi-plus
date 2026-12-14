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
  totalTesters: number
  syncedAt: string
  sourceMode: 'live' | 'snapshot'
  isSyncing: boolean
  onSyncNow: () => void
  onOpenSubmitModal: () => void
}

function PalmSilhouette({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 180 44"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none h-full w-auto select-none opacity-35 ${
        flip ? '-scale-x-100' : ''
      }`}
    >
      <path
        d="M0 44V18C18 14 38 15 58 24C44 12 31 6 14 4C35 2 56 8 74 22C67 10 56 3 42 0H70C80 7 88 16 94 27C102 18 116 14 134 15C119 19 108 26 102 36C116 30 134 28 154 32C136 35 122 39 112 44H0Z"
        fill="#1e1535"
      />
    </svg>
  )
}

export function Navbar({
  activeTab,
  onSelectTab,
  compareCount,
  watchlistCount,
  feedCount,
  totalTesters,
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
    {
      id: 'watchlist',
      label: 'Watchlist',
      count: watchlistCount > 0 ? String(watchlistCount) : undefined,
    },
  ]

  return (
    <div className="sticky top-0 z-40">
      {/* Signature Rockstar-style Animated Leonida Sunset Announcement Ribbon */}
      <div className="rs-sunset-ribbon relative flex h-9 items-center justify-center overflow-hidden px-4 text-[#19142c]">
        <div className="absolute inset-y-0 left-0 hidden sm:block">
          <PalmSilhouette />
        </div>
        <div className="absolute inset-y-0 right-0 hidden sm:block">
          <PalmSilhouette flip />
        </div>

        <p className="relative z-10 truncate font-telemetry text-[10px] font-bold uppercase tracking-[0.18em] sm:text-[11px]">
          PORTWATCH VI+ LIVE TELEMETRY · {totalTesters.toLocaleString()} LAB TESTERS · AUTO-SYNCED EVERY 2 HOURS
        </p>
      </div>

      {/* Minimalist Rockstar-style Obsidian-Indigo Header */}
      <header className="border-b border-white/[0.07] bg-[#111117]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1060px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Frameless Rockstar-style VI+ Monogram */}
          <button
            id="nav-brand-home"
            type="button"
            onClick={() => onSelectTab('race')}
            className="group flex shrink-0 items-baseline gap-2 text-left focus:outline-none"
          >
            <span className="font-artdeco text-[26px] font-extrabold tracking-tight text-white transition-colors group-hover:text-[#FFF9CB]">
              VI<span className="text-[#FFB2C6]">+</span>
            </span>
            <span className="hidden font-telemetry text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A6A5BD] transition-colors group-hover:text-[#FFF9CB] sm:inline">
              PORTWATCH
            </span>
          </button>

          {/* Clean Editorial Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-white/[0.08] text-[#FFF9CB]'
                      : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                  }`}
                >
                  {item.id === 'estimator' && (
                    <Gauge
                      className={`h-3.5 w-3.5 ${
                        isActive ? 'text-[#EEFF99]' : 'text-[#84839E]'
                      }`}
                    />
                  )}
                  <span>{item.label}</span>
                  {item.count && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-telemetry text-[10px] leading-none ${
                        isActive
                          ? 'bg-[#FFB2C6]/20 text-[#FFB2C6]'
                          : 'bg-white/[0.06] text-[#8A89A6]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Controls: Quiet Live Sync + Rockstar Pastel Pink Pill CTA */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              id="sync-live-data-btn"
              type="button"
              disabled={isSyncing}
              onClick={onSyncNow}
              title="Auto-checks every 2 hours · Click to sync live now"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.12] bg-white/[0.03] px-3 py-1.5 font-telemetry text-[11px] text-[#B8B6CE] transition-colors hover:border-[#FFF9CB]/45 hover:text-[#FFF9CB] sm:inline-flex"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSyncing
                    ? 'bg-[#FFDF80]'
                    : sourceMode === 'live'
                      ? 'bg-[#99FFAA]'
                      : 'bg-[#FFB2C6]'
                }`}
              />
              <span>
                {isSyncing ? 'Syncing…' : formatRelativeTime(syncedAt)}
              </span>
              <RefreshCw
                className={`h-3 w-3 opacity-75 ${isSyncing ? 'animate-spin' : ''}`}
              />
            </button>

            <button
              id="open-submit-report-btn"
              type="button"
              onClick={onOpenSubmitModal}
              className="rs-pill-pink inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 py-1.5 text-xs font-bold active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.75]" />
              <span>Log Run</span>
            </button>
          </div>
        </div>

        {/* Mobile Scrollable Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.06] px-4 py-2 lg:hidden"
        >
          {navLinks.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                id={`mobile-nav-tab-${item.id}`}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#FFB2C6] text-[#111117]'
                    : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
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
      </header>
    </div>
  )
}
