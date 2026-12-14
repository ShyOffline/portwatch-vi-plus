import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Gauge,
  GitCompareArrows,
  Search,
  Skull,
  Sparkles,
  Star,
  Users,
  X,
  Zap,
} from 'lucide-react'
import {
  VERIFIED_TESTER_THRESHOLD,
  getBuildPlayabilityScore,
  getEffectiveTelemetry,
} from '../data/builds'
import type {
  HardwareTag,
  PortBuild,
  RtMode,
  SortOption,
} from '../types/telemetry'
import { BuildDetailDrawer } from './BuildDetailDrawer'

interface LeaderboardProps {
  builds: PortBuild[]
  rtMode: RtMode
  onChangeRtMode: (mode: RtMode) => void
  upscaled: boolean
  onToggleUpscaled: (val: boolean) => void
  expandedBuildId: string | null
  onToggleExpand: (buildId: string) => void
  starredIds: Set<string>
  onToggleStar: (build: PortBuild) => void
  compareIds: string[]
  onToggleCompare: (buildId: string) => void
  onLogReport: (buildId: string) => void
  onOpenEstimator: () => void
}

const HARDWARE_PILLS: { tag: HardwareTag; label: string }[] = [
  { tag: 'AMD', label: 'AMD' },
  { tag: 'NVIDIA', label: 'NVIDIA' },
  { tag: 'Intel', label: 'Intel' },
  { tag: 'Windows', label: 'Windows' },
  { tag: 'Linux', label: 'Linux' },
  { tag: 'Handheld', label: 'Handheld' },
]

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

function getHardwarePillStyle(tag: HardwareTag): string {
  if (tag === 'NVIDIA') return 'border-[#84CC16]/35 bg-[#84CC16]/10 text-[#BEF264]'
  if (tag === 'AMD') return 'border-[#F43F5E]/35 bg-[#F43F5E]/10 text-[#FDA4AF]'
  if (tag === 'Intel') return 'border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#7DD3FC]'
  if (tag === 'Linux') return 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FCD34D]'
  return 'border-white/[0.12] bg-white/[0.04] text-[#D5DFEF]'
}

export function Leaderboard({
  builds,
  rtMode,
  onChangeRtMode,
  upscaled,
  onToggleUpscaled,
  expandedBuildId,
  onToggleExpand,
  starredIds,
  onToggleStar,
  compareIds,
  onToggleCompare,
  onLogReport,
  onOpenEstimator,
}: LeaderboardProps) {
  const [search, setSearch] = useState('')
  const [selectedHardware, setSelectedHardware] = useState<HardwareTag[]>([])
  const [sortBy, setSortBy] = useState<SortOption>('score')
  const [showQuarantined, setShowQuarantined] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const toggleHardwareTag = (tag: HardwareTag) => {
    setSelectedHardware((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    )
  }

  const clearFilters = () => {
    setSearch('')
    setSelectedHardware([])
  }

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase()
    const matches = builds.filter((b) => {
      if (q) {
        const hay =
          `${b.name} ${b.repoSlug ?? ''} ${b.architecture} ${b.latestRelease?.tag ?? ''} ${b.summary}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (selectedHardware.length > 0) {
        for (const tag of selectedHardware) {
          if (!b.hardware.includes(tag)) return false
        }
      }
      return true
    })

    const sortFn = (a: PortBuild, b: PortBuild) => {
      if (sortBy === 'score') {
        const diff = getBuildPlayabilityScore(b, rtMode) - getBuildPlayabilityScore(a, rtMode)
        return diff !== 0 ? diff : b.testersCount - a.testersCount
      }
      if (sortBy === 'fps3d') {
        const ea = getEffectiveTelemetry(a, rtMode, upscaled)
        const eb = getEffectiveTelemetry(b, rtMode, upscaled)
        return eb.avgFps - ea.avgFps
      }
      if (sortBy === 'vram') {
        const ea = getEffectiveTelemetry(a, rtMode, upscaled)
        const eb = getEffectiveTelemetry(b, rtMode, upscaled)
        const va = ea.vramGb === 0 ? 999 : ea.vramGb
        const vb = eb.vramGb === 0 ? 999 : eb.vramGb
        return va - vb
      }
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
    }

    return {
      verified: matches.filter((b) => b.tier === 'verified').sort(sortFn),
      unverified: matches.filter((b) => b.tier === 'unverified').sort(sortFn),
      dmca: matches.filter((b) => b.tier === 'dmca').sort(sortFn),
    }
  }, [builds, search, selectedHardware, sortBy, rtMode, upscaled])

  const renderCard = (build: PortBuild, rankIndex: number | null) => {
    const score = getBuildPlayabilityScore(build, rtMode)
    const eff = getEffectiveTelemetry(build, rtMode, upscaled)
    const isExpanded = expandedBuildId === build.id
    const isStarred = starredIds.has(build.id)
    const isCompared = compareIds.includes(build.id)
    const isDmca = build.tier === 'dmca'
    const isUnverified = build.tier === 'unverified'

    const barFillClass = isDmca
      ? 'race-bar-fill-dmca'
      : isUnverified
        ? 'race-bar-fill-amber'
        : 'race-bar-fill'

    const reachedStatus = isDmca
      ? build.repoStatus === 'Retired'
        ? 'Retired'
        : 'DMCA / Offline'
      : score >= 50
        ? 'Playable'
        : score >= 30
          ? 'In world'
          : 'Early'

    return (
      <article
        key={build.id}
        id={`build-row-${build.id}`}
        className={`telemetry-card rounded-2xl p-5 transition-colors ${
          isExpanded ? 'border-white/[0.15]' : 'hover:border-white/[0.13]'
        } ${isDmca ? 'opacity-80' : ''}`}
      >
        {/* Main Clickable Card Header */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onToggleExpand(build.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onToggleExpand(build.id)
            }
          }}
          className="cursor-pointer space-y-3.5"
        >
          {/* Row 1: Rank + Avatar + Identity | Big Score + Quick Actions */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              {/* Rank */}
              <div className="w-6 shrink-0 text-center">
                {rankIndex !== null ? (
                  <span
                    className={`font-display text-lg font-bold ${
                      rankIndex === 0
                        ? 'text-[#00E5FF]'
                        : rankIndex === 1
                          ? 'text-[#D5DFEF]'
                          : 'text-[#6B778F]'
                    }`}
                  >
                    {rankIndex + 1}
                  </span>
                ) : (
                  <span
                    className={`font-telemetry text-[10px] font-bold uppercase ${
                      isDmca ? 'text-[#FF6AA8]' : 'text-[#FBBF24]'
                    }`}
                  >
                    {isDmca ? 'RIP' : 'NEW'}
                  </span>
                )}
              </div>

              {/* Avatar */}
              {build.avatarUrl ? (
                <img
                  src={build.avatarUrl}
                  alt={build.name}
                  className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                />
              ) : (
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#192033] font-display text-sm font-bold text-[#00E5FF] ring-1 ring-white/10">
                  {build.name.slice(0, 2).toUpperCase()}
                </span>
              )}

              {/* Title + Repo + Latest Release */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    className={`font-display text-base font-bold ${
                      isDmca
                        ? 'text-[#C2A6B4] line-through decoration-[#FF2A85]/60'
                        : 'text-[#F5F8FD]'
                    }`}
                  >
                    {build.name}
                  </h3>
                  {build.latestRelease?.tag && (
                    <span className="rounded-full border border-[#10E3B4]/35 bg-[#10E3B4]/10 px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#6EE7B7]">
                      {build.latestRelease.tag}
                    </span>
                  )}
                  <span className="font-telemetry text-[11px] text-[#6B778F]">
                    {build.lastUpdatedLabel}
                  </span>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#7D89A1]">
                  {build.repoUrl ? (
                    <a
                      href={build.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-telemetry text-[11px] text-[#8B97AF] hover:text-[#00E5FF]"
                    >
                      <span>{build.repoSlug}</span>
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                  ) : (
                    <span className="font-telemetry text-[11px] text-[#6B778F]">
                      {build.repoSlug || 'No public repository'}
                    </span>
                  )}
                  {build.githubStars != null && build.githubStars > 0 && (
                    <span className="font-telemetry text-[11px] text-[#9AA6BE]">
                      · ★ {formatStars(build.githubStars)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Score + Actions */}
            <div className="flex shrink-0 items-start gap-3">
              <div className="text-right">
                <div className="font-display text-2xl font-bold leading-none text-[#F5F8FD] sm:text-[26px]">
                  {score.toFixed(1)}
                  <span className="text-sm font-medium text-[#7D89A1]">%</span>
                </div>
                <p
                  className={`mt-1 font-telemetry text-[11px] ${
                    isDmca
                      ? 'text-[#FF7AB4]'
                      : isUnverified
                        ? 'text-[#FBBF24]'
                        : 'text-[#8B97AF]'
                  }`}
                >
                  {reachedStatus}
                </p>
              </div>

              <div
                className="hidden items-center gap-1 pt-0.5 sm:flex"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  id={`row-star-${build.id}`}
                  type="button"
                  title={isStarred ? 'Remove from Watchlist' : 'Star to Watchlist'}
                  onClick={() => onToggleStar(build)}
                  className={`rounded-full p-1.5 transition-colors ${
                    isStarred
                      ? 'bg-[#00E5FF]/15 text-[#00E5FF]'
                      : 'text-[#6B778F] hover:bg-white/[0.06] hover:text-[#E8EDF5]'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#00E5FF]' : ''}`} />
                </button>
                <button
                  id={`row-compare-${build.id}`}
                  type="button"
                  title={
                    isCompared
                      ? 'Remove from Comparator'
                      : compareIds.length >= 3
                        ? 'Comparator full (3 max)'
                        : 'Compare build'
                  }
                  disabled={!isCompared && compareIds.length >= 3}
                  onClick={() => onToggleCompare(build.id)}
                  className={`rounded-full p-1.5 transition-colors disabled:opacity-30 ${
                    isCompared
                      ? 'bg-[#FF2A85]/18 text-[#FF7AB4]'
                      : 'text-[#6B778F] hover:bg-white/[0.06] hover:text-[#E8EDF5]'
                  }`}
                >
                  {isCompared ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <GitCompareArrows className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Toggle details for ${build.name}`}
                  onClick={() => onToggleExpand(build.id)}
                  className="rounded-full p-1.5 text-[#6B778F] hover:bg-white/[0.06] hover:text-white"
                >
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[#00E5FF]" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Clean Hardware & Telemetry Pill Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pl-0 sm:pl-9">
            {/* Left Pills: RT mode + OS + GPU Vendors */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-2.5 py-0.5 font-telemetry text-[10px] font-semibold ${
                  eff.activeRtOn
                    ? 'bg-[#FF2A85]/20 text-[#FF8CB9] ring-1 ring-[#FF2A85]/40'
                    : 'bg-[#EDF2FA] text-[#090B10]'
                }`}
              >
                {eff.activeRtOn ? 'RT on' : 'RT off'}
              </span>
              {build.hardware.slice(0, 5).map((hw) => (
                <span
                  key={hw}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getHardwarePillStyle(hw)}`}
                >
                  {hw}
                </span>
              ))}
            </div>

            {/* Right Telemetry Pills: 3D FPS, VRAM, Testers, Crash Rate */}
            <div className="flex flex-wrap items-center gap-3 font-telemetry text-xs">
              <span className="text-[#00E5FF] font-semibold">
                {eff.avgFps > 0 ? `${eff.avgFps} FPS` : '0 FPS'}
                <span className="ml-1 text-[10px] font-normal text-[#7D89A1]">3D</span>
              </span>
              {eff.vramGb > 0 && (
                <span className="text-[#CBD5E7]">
                  {eff.vramGb.toFixed(1)} <span className="text-[10px] text-[#7D89A1]">GB</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[#9AA6BE]">
                <Users className="h-3 w-3 text-[#6B778F]" />
                {build.testersCount.toLocaleString()}
              </span>
              {build.crashesPerHour != null && build.crashesPerHour > 0 && (
                <span
                  title="Crashes per hour in PortWatch Lab"
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    build.crashesPerHour <= 0.35
                      ? 'bg-[#10E3B4]/12 text-[#34D399]'
                      : build.crashesPerHour <= 0.75
                        ? 'bg-[#F59E0B]/12 text-[#FBBF24]'
                        : 'bg-[#FF2A85]/14 text-[#FF7AB4]'
                  }`}
                >
                  <Zap className="h-2.5 w-2.5" />
                  {build.crashesPerHour.toFixed(2)}/h
                </span>
              )}
            </div>
          </div>

          {/* Row 3: Sleek Progress Track + Milestone Dots */}
          <div className="pl-0 sm:pl-9">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className={`${barFillClass} h-full rounded-full transition-all duration-500`}
                style={{ width: `${Math.min(100, Math.max(2, score))}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#7D89A1]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                {['Exe runs', 'First frame', 'Main menu', 'In the world', 'Playable'].map(
                  (label, i) => {
                    const reached = score >= (i + 1) * 10
                    return (
                      <span
                        key={label}
                        className={`inline-flex items-center gap-1 ${
                          reached ? 'text-[#B3BFD4]' : 'text-[#4B556B]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            reached ? 'bg-[#00D4FF]' : 'bg-white/15'
                          }`}
                        />
                        {label}
                      </span>
                    )
                  },
                )}
              </div>
              <span className="font-telemetry text-[#6B778F]">
                {isExpanded
                  ? 'Hide details ▲'
                  : build.latestRelease
                    ? `Release notes & splits ▼`
                    : 'View splits & details ▼'}
              </span>
            </div>
          </div>
        </div>

        {/* Expanded Details + Real GitHub Release Notes */}
        {isExpanded && (
          <BuildDetailDrawer
            build={build}
            allBuilds={builds}
            rtMode={rtMode}
            isStarred={isStarred}
            isCompared={isCompared}
            compareFull={compareIds.length >= 3}
            onToggleStar={onToggleStar}
            onToggleCompare={onToggleCompare}
            onLogReport={onLogReport}
            onSelectSuccessor={(succId) => onToggleExpand(succId)}
          />
        )}
      </article>
    )
  }

  return (
    <section aria-label="The race leaderboard" className="space-y-6">
      {/* Clean Editorial Header */}
      <div className="space-y-2.5 pt-2">
        <p className="font-telemetry text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7D89A1]">
          LEADERBOARD
        </p>
        <h2 className="font-display text-3xl font-bold tracking-tight text-[#F5F8FD] sm:text-4xl">
          The race
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-[#8F9BB3]">
          Active GTA VI compatibility layers tested in PortWatch Lab, ranked by
          independent community telemetry at 1440p. Click any build to inspect
          real GitHub release notes, hardware splits, and visual fidelity ratings.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            id="race-open-estimator-cta"
            type="button"
            onClick={onOpenEstimator}
            className="inline-flex items-center gap-2 rounded-full border border-[#10E3B4]/35 bg-[#10E3B4]/[0.07] px-4 py-1.5 text-xs font-semibold text-[#8CECD7] transition-colors hover:border-[#10E3B4]/60 hover:text-[#10E3B4]"
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>How will they run on your PC? Estimate your FPS</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2">
            <button
              id="toggle-render-upscaled"
              type="button"
              onClick={() => onToggleUpscaled(!upscaled)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                upscaled
                  ? 'border-[#00E5FF]/40 bg-[#00E5FF]/14 text-[#00E5FF]'
                  : 'border-white/[0.08] bg-[#10131D] text-[#8B97AF] hover:text-white'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              <span>{upscaled ? 'FG Est. On' : 'Native FPS'}</span>
            </button>

            <div className="relative w-44 sm:w-52">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B778F]" />
              <input
                id="leaderboard-search-input"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter builds…"
                className="w-full rounded-full border border-white/[0.08] bg-[#10131D] py-1.5 pr-7 pl-8 text-xs text-[#E8EDF5] placeholder-[#5F6B82] focus:border-[#00E5FF]/45 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#6B778F] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Single Clean Filter Row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Best mode / RT on / RT off segmented control */}
        <div className="inline-flex shrink-0 rounded-full border border-white/[0.08] bg-[#10131D] p-1">
          {(
            [
              { id: 'best', label: 'Best mode' },
              { id: 'on', label: 'RT on' },
              { id: 'off', label: 'RT off' },
            ] as { id: RtMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              id={`toggle-rt-${opt.id}`}
              type="button"
              onClick={() => onChangeRtMode(opt.id)}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                rtMode === opt.id
                  ? 'bg-white/[0.12] text-[#F5F8FD]'
                  : 'text-[#8B97AF] hover:text-[#E2E9F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Runs on pills */}
        <div className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/[0.08] bg-[#10131D] px-2 py-1">
          <span className="px-1.5 text-[11px] text-[#6B778F]">Runs on</span>
          {HARDWARE_PILLS.map((pill) => {
            const active = selectedHardware.includes(pill.tag)
            return (
              <button
                key={pill.tag}
                id={`filter-pill-${pill.tag.toLowerCase()}`}
                type="button"
                onClick={() => toggleHardwareTag(pill.tag)}
                className={`rounded-full px-2 py-0.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#00E5FF]/15 text-[#00E5FF] ring-1 ring-[#00E5FF]/40'
                    : 'text-[#9AA6BE] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        {/* Sort */}
        <div className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#10131D] px-3 py-1.5 text-xs">
          <span className="text-[#6B778F]">Sort</span>
          <select
            id="leaderboard-sort-select"
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-transparent font-medium text-[#E8EDF5] focus:outline-none"
          >
            <option value="score" className="bg-[#10131D]">
              Progress
            </option>
            <option value="fps3d" className="bg-[#10131D]">
              3D FPS
            </option>
            <option value="vram" className="bg-[#10131D]">
              Lowest VRAM
            </option>
            <option value="updated" className="bg-[#10131D]">
              Latest release
            </option>
          </select>
        </div>

        {(selectedHardware.length > 0 || search) && (
          <button
            id="clear-leaderboard-filters-btn"
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#FF7AB4] hover:text-[#FFA6CC]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* TIER 1: RANKED LAB VERIFIED BUILD CARDS */}
      <div className="space-y-3">
        {filteredAndSorted.verified.length > 0 ? (
          filteredAndSorted.verified.map((b, idx) => renderCard(b, idx))
        ) : (
          <div className="telemetry-card rounded-2xl p-8 text-center text-sm text-[#8B97AF]">
            No ranked builds match your active filters.
          </div>
        )}
      </div>

      {/* TIER 2: COLLAPSIBLE EARLY TESTING / QUARANTINED */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0D1018]">
        <button
          id="toggle-quarantined-section-btn"
          type="button"
          onClick={() => setShowQuarantined((p) => !p)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            <span className="font-display text-sm font-bold text-[#F1F5FB]">
              Early Lab Builds &amp; Quarantine
            </span>
            <span className="rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 font-telemetry text-[11px] font-semibold text-[#FBBF24]">
              {filteredAndSorted.unverified.length} builds · &lt;{VERIFIED_TESTER_THRESHOLD} testers
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-telemetry text-xs text-[#8B97AF]">
            <span>{showQuarantined ? 'Hide' : 'Show'}</span>
            {showQuarantined ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showQuarantined && (
          <div className="space-y-3 border-t border-white/[0.06] p-4">
            {filteredAndSorted.unverified.map((b) => renderCard(b, null))}
          </div>
        )}
      </div>

      {/* TIER 3: COLLAPSIBLE DMCA TOMBSTONES & ARCHIVED */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0D1018]">
        <button
          id="toggle-archived-section-btn"
          type="button"
          onClick={() => setShowArchived((p) => !p)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Skull className="h-4 w-4 text-[#FF2A85]" />
            <span className="font-display text-sm font-bold text-[#F1F5FB]">
              DMCA Tombstones &amp; Retired Builds
            </span>
            <span className="rounded-full bg-[#FF2A85]/15 px-2.5 py-0.5 font-telemetry text-[11px] font-semibold text-[#FF7AB4]">
              {filteredAndSorted.dmca.length} archived
            </span>
            <span className="hidden font-telemetry text-[11px] text-[#6B778F] sm:inline">
              VIctory-NVIDIA · Belobug · Leonida · VIctory…
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-telemetry text-xs text-[#8B97AF]">
            <span>{showArchived ? 'Hide' : 'Show'}</span>
            {showArchived ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showArchived && (
          <div className="space-y-3 border-t border-white/[0.06] p-4">
            {filteredAndSorted.dmca.map((b) => renderCard(b, null))}
          </div>
        )}
      </div>
    </section>
  )
}
