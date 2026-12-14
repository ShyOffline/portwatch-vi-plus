import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Filter,
  GitCompareArrows,
  Search,
  Skull,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react'
import {
  VERIFIED_TESTER_THRESHOLD,
  getBuildPlayabilityScore,
  getEffectiveTelemetry,
} from '../data/builds'
import type { HardwareTag, PortBuild, SortOption } from '../types/telemetry'
import { BuildDetailDrawer } from './BuildDetailDrawer'

interface LeaderboardProps {
  builds: PortBuild[]
  rtOn: boolean
  onToggleRt: (val: boolean) => void
  upscaled: boolean
  onToggleUpscaled: (val: boolean) => void
  expandedBuildId: string | null
  onToggleExpand: (buildId: string) => void
  starredIds: Set<string>
  onToggleStar: (build: PortBuild) => void
  compareIds: string[]
  onToggleCompare: (buildId: string) => void
  onLogReport: (buildId: string) => void
}

const HARDWARE_PILLS: { tag: HardwareTag; label: string }[] = [
  { tag: 'NVIDIA', label: 'NVIDIA' },
  { tag: 'AMD', label: 'AMD' },
  { tag: 'Intel', label: 'Intel' },
  { tag: 'Windows', label: 'Windows' },
  { tag: 'Linux', label: 'Linux (Proton/VKD3D)' },
  { tag: 'Handheld', label: 'Handhelds (Ally X / Legion Go)' },
]

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

function MiniSparkline({ points, accent }: { points: number[]; accent: string }) {
  if (points.length < 2) return null
  const width = 68
  const height = 22
  const max = Math.max(...points, 100)
  const min = Math.min(...points, 0)
  const range = Math.max(1, max - min)

  const coords = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * (width - 4) + 2
      const y = height - 3 - ((v - min) / range) * (height - 6)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const lastPoint = coords.split(' ').at(-1)?.split(',') ?? ['0', '0']

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={accent}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
      <circle
        cx={Number(lastPoint[0])}
        cy={Number(lastPoint[1])}
        r="2.4"
        fill={accent}
      />
    </svg>
  )
}

export function Leaderboard({
  builds,
  rtOn,
  onToggleRt,
  upscaled,
  onToggleUpscaled,
  expandedBuildId,
  onToggleExpand,
  starredIds,
  onToggleStar,
  compareIds,
  onToggleCompare,
  onLogReport,
}: LeaderboardProps) {
  const [search, setSearch] = useState('')
  const [selectedHardware, setSelectedHardware] = useState<HardwareTag[]>([])
  const [sortBy, setSortBy] = useState<SortOption>('score')
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [showAllQuarantined, setShowAllQuarantined] = useState(false)
  const [showAllArchived, setShowAllArchived] = useState(false)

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
          `${b.name} ${b.repoSlug ?? ''} ${b.architecture} ${b.maintainer} ${b.summary}`.toLowerCase()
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
        const diff = getBuildPlayabilityScore(b, rtOn) - getBuildPlayabilityScore(a, rtOn)
        return diff !== 0 ? diff : b.testersCount - a.testersCount
      }
      if (sortBy === 'fps3d') {
        const ea = getEffectiveTelemetry(a, rtOn, upscaled)
        const eb = getEffectiveTelemetry(b, rtOn, upscaled)
        return eb.avgFps - ea.avgFps
      }
      if (sortBy === 'vram') {
        const ea = getEffectiveTelemetry(a, rtOn, upscaled)
        const eb = getEffectiveTelemetry(b, rtOn, upscaled)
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
  }, [builds, search, selectedHardware, sortBy, rtOn, upscaled])

  const visibleQuarantined = showAllQuarantined
    ? filteredAndSorted.unverified
    : filteredAndSorted.unverified.slice(0, 6)

  const visibleArchived = showAllArchived
    ? filteredAndSorted.dmca
    : filteredAndSorted.dmca.slice(0, 6)

  const renderRow = (build: PortBuild, rankIndex: number | null) => {
    const score = getBuildPlayabilityScore(build, rtOn)
    const eff = getEffectiveTelemetry(build, rtOn, upscaled)
    const isExpanded = expandedBuildId === build.id
    const isStarred = starredIds.has(build.id)
    const isCompared = compareIds.includes(build.id)
    const isDmca = build.tier === 'dmca'
    const isUnverified = build.tier === 'unverified'
    const sparkAccent = isDmca ? '#FF2A85' : isUnverified ? '#F59E0B' : '#00F0FF'
    const rtUnavailable = rtOn && !eff.rtSupported

    return (
      <div
        key={build.id}
        id={`build-row-${build.id}`}
        className={`border-b border-white/[0.06] last:border-b-0 transition-colors ${
          isExpanded ? 'bg-white/[0.025]' : 'hover:bg-white/[0.02]'
        } ${isDmca ? 'opacity-85' : ''}`}
      >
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
          className="grid cursor-pointer grid-cols-1 gap-3 px-4 py-3.5 sm:px-5 lg:grid-cols-[40px_minmax(210px,1.5fr)_110px_64px_158px_80px_102px_88px] lg:items-center lg:gap-3"
        >
          {/* Rank / Tier Indicator */}
          <div className="flex items-center justify-between lg:justify-start">
            {rankIndex !== null ? (
              <span
                className={`font-telemetry text-sm font-bold ${
                  rankIndex === 0
                    ? 'text-[#00F0FF]'
                    : rankIndex === 1
                      ? 'text-[#E8EDF5]'
                      : 'text-[#8B97AF]'
                }`}
              >
                #{String(rankIndex + 1).padStart(2, '0')}
              </span>
            ) : isUnverified ? (
              <span className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#FBBF24]">
                EARLY
              </span>
            ) : (
              <span className="rounded border border-[#FF2A85]/30 bg-[#FF2A85]/10 px-1.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#FF6AA8]">
                {build.repoStatus === 'Retired' ? 'RET' : 'DMCA'}
              </span>
            )}

            {/* Mobile right-aligned score */}
            <div className="flex items-center gap-2 lg:hidden">
              <span className="font-telemetry text-sm font-bold text-[#F1F5FB]">
                {score.toFixed(1)}
                <span className="text-[11px] font-normal text-[#6B778F]">/100</span>
              </span>
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-[#00F0FF]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6B778F]" />
              )}
            </div>
          </div>

          {/* Project Info */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-display text-sm font-semibold ${
                  isDmca ? 'text-[#C2A6B4] line-through decoration-[#FF2A85]/60' : 'text-[#F1F5FB]'
                }`}
              >
                {build.name}
              </span>
              {build.repoUrl ? (
                <a
                  href={build.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 font-telemetry text-[11px] text-[#7D89A1] hover:text-[#00F0FF]"
                >
                  <span className="max-w-[160px] truncate">{build.repoSlug}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              ) : build.repoSlug ? (
                <span className="max-w-[160px] truncate font-telemetry text-[11px] text-[#6B778F]">
                  {build.repoSlug}
                </span>
              ) : (
                <span className="font-telemetry text-[10px] text-[#6B778F]">
                  No public repo
                </span>
              )}
              {build.githubStars != null && build.githubStars > 0 && (
                <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-telemetry text-[10px] text-[#FBBF24]">
                  ★ {formatStars(build.githubStars)}
                </span>
              )}
              {rtUnavailable && (
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-telemetry text-[10px] text-[#94A0B8]">
                  RT-Off shown
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded border border-white/[0.07] bg-[#0E1119] px-1.5 py-0.5 text-[10px] font-medium text-[#9AA6BE]">
                {build.architecture}
              </span>
              {build.hardware.slice(0, 4).map((hw) => (
                <span
                  key={hw}
                  className="rounded bg-white/[0.04] px-1.5 py-0.5 font-telemetry text-[10px] text-[#7D89A1]"
                >
                  {hw}
                </span>
              ))}
              {build.hardware.length > 4 && (
                <span className="font-telemetry text-[10px] text-[#6B778F]">
                  +{build.hardware.length - 4}
                </span>
              )}
            </div>
          </div>

          {/* Unified Score + 5-Segment Bar */}
          <div className="hidden lg:block">
            <div className="flex items-baseline justify-between">
              <span
                className={`font-telemetry text-sm font-bold ${
                  isUnverified
                    ? 'text-[#FBBF24]'
                    : isDmca
                      ? 'text-[#B592A3]'
                      : 'text-[#F1F5FB]'
                }`}
              >
                {score.toFixed(1)}
              </span>
              <span className="font-telemetry text-[10px] text-[#6B778F]">
                {isUnverified ? 'EARLY' : '/ 100'}
              </span>
            </div>
            <div className="mt-1.5 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-white/[0.06]">
              {[
                build.subMetrics.bootMenus,
                build.subMetrics.renderingLighting,
                build.subMetrics.frameRate3d,
                build.subMetrics.audioInput,
                build.subMetrics.stabilitySaves,
              ].map((val, i) => (
                <div
                  key={i}
                  className="h-full flex-1 overflow-hidden bg-white/[0.04]"
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${val}%`,
                      backgroundColor: isDmca
                        ? '#FF2A85'
                        : isUnverified
                          ? '#F59E0B'
                          : '#00F0FF',
                      opacity: 0.45 + (val / 100) * 0.55,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Trend Sparkline */}
          <div className="hidden items-center lg:flex">
            <MiniSparkline
              points={build.history.map((h) => h.score)}
              accent={sparkAccent}
            />
          </div>

          {/* 3D In-Game FPS vs 2D Menu Status */}
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0D1018] px-2.5 py-1.5 lg:block lg:bg-transparent lg:p-0">
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span
                className={`font-telemetry text-sm font-bold ${
                  eff.avgFps >= 26
                    ? 'text-[#00F0FF]'
                    : eff.avgFps >= 15
                      ? 'text-[#E8EDF5]'
                      : 'text-[#FF6AA8]'
                }`}
              >
                {eff.avgFps > 0 ? `${eff.avgFps} FPS` : '0 FPS'}
              </span>
              <span className="font-telemetry text-[10px] text-[#7D89A1]">
                {eff.low1Pct > 0 ? `(1%: ${eff.low1Pct})` : '3D'}
              </span>
            </div>
            <div className="whitespace-nowrap font-telemetry text-[11px] text-[#6B778F]">
              2D Menu: {build.telemetry.menu2d.avgFps > 0 ? `${build.telemetry.menu2d.avgFps} FPS` : 'Boot'}
            </div>
          </div>

          {/* VRAM */}
          <div className="flex items-center justify-between lg:block">
            <span className="text-[11px] text-[#6B778F] lg:hidden">Est. VRAM</span>
            <span
              className={`font-telemetry text-xs font-semibold ${
                eff.vramGb === 0
                  ? 'text-[#6B778F]'
                  : eff.vramGb > 14.5
                    ? 'text-[#FF6AA8]'
                    : eff.vramGb > 11.5
                      ? 'text-[#FBBF24]'
                      : 'text-[#34D399]'
              }`}
            >
              {eff.vramGb > 0 ? `${eff.vramGb.toFixed(1)} GB` : '—'}
            </span>
            <div className="hidden font-telemetry text-[10px] text-[#6B778F] lg:block">
              {rtOn && eff.rtSupported ? 'RT On' : 'RT Off'}
            </div>
          </div>

          {/* Testers / Last Updated */}
          <div className="hidden lg:block">
            <div className="font-telemetry text-xs text-[#C4CFE2]">
              {build.testersCount.toLocaleString()}{' '}
              <span className="text-[10px] text-[#6B778F]">testers</span>
            </div>
            <div className="font-telemetry text-[10px] text-[#6B778F]">
              {build.lastUpdatedLabel}
            </div>
          </div>

          {/* Actions: Star + Compare + Expand */}
          <div
            className="flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              id={`row-star-${build.id}`}
              type="button"
              title={isStarred ? 'Remove from Watchlist' : 'Add to Watchlist'}
              onClick={() => onToggleStar(build)}
              className={`rounded-md border p-1.5 transition-colors ${
                isStarred
                  ? 'border-[#00F0FF]/40 bg-[#00F0FF]/12 text-[#00F0FF]'
                  : 'border-white/[0.08] bg-[#151926] text-[#7D89A1] hover:border-white/[0.16] hover:text-[#E8EDF5]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#00F0FF]' : ''}`} />
            </button>

            <button
              id={`row-compare-${build.id}`}
              type="button"
              title={
                isCompared
                  ? 'Remove from Comparator'
                  : compareIds.length >= 3
                    ? 'Comparator full (3 max)'
                    : 'Pin to Comparator'
              }
              disabled={!isCompared && compareIds.length >= 3}
              onClick={() => onToggleCompare(build.id)}
              className={`rounded-md border p-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                isCompared
                  ? 'border-[#FF2A85]/45 bg-[#FF2A85]/14 text-[#FF6AA8]'
                  : 'border-white/[0.08] bg-[#151926] text-[#7D89A1] hover:border-white/[0.16] hover:text-[#E8EDF5]'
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
              className="hidden rounded-md p-1.5 text-[#7D89A1] transition-colors hover:bg-white/[0.05] hover:text-white lg:inline-flex"
            >
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-[#00F0FF]" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {isExpanded && (
          <BuildDetailDrawer
            build={build}
            allBuilds={builds}
            rtOn={rtOn}
            isStarred={isStarred}
            isCompared={isCompared}
            compareFull={compareIds.length >= 3}
            onToggleStar={onToggleStar}
            onToggleCompare={onToggleCompare}
            onLogReport={onLogReport}
            onSelectSuccessor={(succId) => onToggleExpand(succId)}
          />
        )}
      </div>
    )
  }

  return (
    <section aria-label="The Race interactive leaderboard" className="space-y-5">
      {/* Control Strip */}
      <div className="telemetry-card rounded-2xl p-4">
        <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
          {/* Global Telemetry Mode Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            {/* RT Toggle */}
            <div className="inline-flex shrink-0 rounded-lg border border-white/[0.08] bg-[#0B0E15] p-0.5">
              <button
                id="toggle-rt-off"
                type="button"
                onClick={() => onToggleRt(false)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 font-telemetry text-xs font-medium transition-colors ${
                  !rtOn
                    ? 'bg-[#192030] text-[#00F0FF] shadow-sm'
                    : 'text-[#7D89A1] hover:text-[#D5DFEF]'
                }`}
              >
                RT Off
              </button>
              <button
                id="toggle-rt-on"
                type="button"
                onClick={() => onToggleRt(true)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-1.5 font-telemetry text-xs font-medium transition-colors ${
                  rtOn
                    ? 'bg-[#FF2A85]/20 text-[#FF7AB4] shadow-sm'
                    : 'text-[#7D89A1] hover:text-[#D5DFEF]'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span>RT On</span>
              </button>
            </div>

            {/* Native vs Upscaled / FG Toggle */}
            <div className="inline-flex shrink-0 rounded-lg border border-white/[0.08] bg-[#0B0E15] p-0.5">
              <button
                id="toggle-render-native"
                type="button"
                onClick={() => onToggleUpscaled(false)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 font-telemetry text-xs font-medium transition-colors ${
                  !upscaled
                    ? 'bg-[#192030] text-[#00F0FF] shadow-sm'
                    : 'text-[#7D89A1] hover:text-[#D5DFEF]'
                }`}
              >
                Native Lab
              </button>
              <button
                id="toggle-render-upscaled"
                type="button"
                onClick={() => onToggleUpscaled(true)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-1.5 font-telemetry text-xs font-medium transition-colors ${
                  upscaled
                    ? 'bg-[#00F0FF]/18 text-[#00F0FF] shadow-sm'
                    : 'text-[#7D89A1] hover:text-[#D5DFEF]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Upscaled / FG Est.</span>
              </button>
            </div>

            <button
              id="toggle-hardware-filters-btn"
              type="button"
              onClick={() => setFiltersOpen((p) => !p)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/[0.08] bg-[#141824] px-3 py-1.5 text-xs font-medium text-[#C4CFE2] transition-colors hover:bg-[#1B2030]"
            >
              <Filter className="h-3.5 w-3.5 text-[#00F0FF]" />
              <span>Hardware</span>
              {selectedHardware.length > 0 && (
                <span className="rounded bg-[#00F0FF]/20 px-1.5 py-0.5 font-telemetry text-[10px] text-[#00F0FF]">
                  {selectedHardware.length}
                </span>
              )}
            </button>
          </div>

          {/* Search & Sort */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 2xl:w-56 2xl:flex-none">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B778F]" />
              <input
                id="leaderboard-search-input"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vodka, LarpCity, MiniXS..."
                className="w-full rounded-lg border border-white/[0.09] bg-[#0B0E15] py-1.5 pr-8 pl-8 text-xs text-[#E8EDF5] placeholder-[#5F6B82] focus:border-[#00F0FF]/50 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#6B778F] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#6B778F]" />
              <select
                id="leaderboard-sort-select"
                aria-label="Sort projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full appearance-none rounded-lg border border-white/[0.09] bg-[#0B0E15] py-1.5 pr-7 pl-8 text-xs font-medium text-[#D5DFEF] focus:border-[#00F0FF]/50 focus:outline-none sm:w-auto"
              >
                <option value="score">Sort: Lab Score</option>
                <option value="fps3d">Sort: 3D In-Game FPS</option>
                <option value="vram">Sort: Lowest VRAM</option>
                <option value="updated">Sort: Most Recently Pushed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Collapsible Hardware Filter Pills */}
        {filtersOpen && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
            <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#6B778F]">
              Filter Targets:
            </span>
            {HARDWARE_PILLS.map((pill) => {
              const active = selectedHardware.includes(pill.tag)
              return (
                <button
                  key={pill.tag}
                  id={`filter-pill-${pill.tag.toLowerCase()}`}
                  type="button"
                  onClick={() => toggleHardwareTag(pill.tag)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#00F0FF]/45 bg-[#00F0FF]/14 text-[#00F0FF]'
                      : 'border-white/[0.07] bg-[#0D1018] text-[#8B97AF] hover:border-white/[0.15] hover:text-[#E8EDF5]'
                  }`}
                >
                  {pill.label}
                </button>
              )
            })}
            {(selectedHardware.length > 0 || search) && (
              <button
                id="clear-leaderboard-filters-btn"
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#FF6AA8] hover:text-[#FF94C0]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* TIER 1: LAB VERIFIED LEADERBOARD */}
      <div className="telemetry-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#141926]/80 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-[#00F0FF]" />
            <h2 className="font-display text-sm font-bold tracking-tight text-[#F1F5FB] sm:text-base">
              The Race — Lab Verified Leaderboard
            </h2>
            <span className="rounded bg-[#00F0FF]/12 px-2 py-0.5 font-telemetry text-[11px] font-semibold text-[#00F0FF]">
              {filteredAndSorted.verified.length} active
            </span>
          </div>
          <p className="font-telemetry text-[11px] text-[#8B97AF]">
            Active public builds with ≥{VERIFIED_TESTER_THRESHOLD} independent PortWatch Lab testers · Click row for splits
          </p>
        </div>

        {/* Desktop Column Headers */}
        <div className="hidden grid-cols-[40px_minmax(210px,1.5fr)_110px_64px_158px_80px_102px_88px] items-center gap-3 border-b border-white/[0.06] bg-[#0E1119] px-5 py-2 font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#6B778F] lg:grid">
          <span>Rank</span>
          <span>Project &amp; GitHub Repo</span>
          <span>Lab Score</span>
          <span>Trend</span>
          <span>3D Lab FPS / 2D</span>
          <span>VRAM</span>
          <span>Testers</span>
          <span className="text-right">Actions</span>
        </div>

        {filteredAndSorted.verified.length > 0 ? (
          <div>
            {filteredAndSorted.verified.map((b, idx) => renderRow(b, idx))}
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-sm text-[#8B97AF]">
            No Lab Verified builds match your current hardware/search filter.
          </div>
        )}
      </div>

      {/* TIER 2: UNVERIFIED / EARLY TESTING QUARANTINE */}
      <div className="telemetry-card overflow-hidden rounded-2xl border-[#F59E0B]/20">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/15 bg-[#191611] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            <h3 className="font-display text-sm font-bold text-[#FDE68A]">
              Quarantined — Early Lab Builds (&lt;{VERIFIED_TESTER_THRESHOLD} Testers)
            </h3>
            <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 font-telemetry text-[11px] font-semibold text-[#FBBF24]">
              {filteredAndSorted.unverified.length} isolated
            </span>
          </div>
          <p className="font-telemetry text-[11px] text-[#C8A86B]">
            Real active GitHub efforts awaiting {VERIFIED_TESTER_THRESHOLD}+ independent testers to enter rankings
          </p>
        </div>
        {visibleQuarantined.length > 0 ? (
          <div>
            {visibleQuarantined.map((b) => renderRow(b, null))}
            {filteredAndSorted.unverified.length > 6 && (
              <div className="border-t border-white/[0.06] bg-[#0D1017] px-5 py-2.5 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllQuarantined((p) => !p)}
                  className="font-telemetry text-xs font-medium text-[#FBBF24] hover:underline"
                >
                  {showAllQuarantined
                    ? 'Show fewer early builds'
                    : `Show all ${filteredAndSorted.unverified.length} quarantined early builds`}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 py-6 text-center text-xs text-[#8B97AF]">
            No quarantined projects match your filter.
          </div>
        )}
      </div>

      {/* TIER 3: ARCHIVED / DMCA TOMBSTONES */}
      <div className="telemetry-card overflow-hidden rounded-2xl border-[#FF2A85]/20">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FF2A85]/15 bg-[#181018] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Skull className="h-4 w-4 text-[#FF2A85]" />
            <h3 className="font-display text-sm font-bold text-[#FFC2DC]">
              Archived — DMCA Takedown Tombstones &amp; Retired Lab Builds
            </h3>
            <span className="rounded bg-[#FF2A85]/15 px-2 py-0.5 font-telemetry text-[11px] font-semibold text-[#FF6AA8]">
              {filteredAndSorted.dmca.length} archived
            </span>
          </div>
          <p className="font-telemetry text-[11px] text-[#B8879D]">
            Take-Two DMCA takedowns, ToS removals, HTTP 404 repos, and retired milestones
          </p>
        </div>
        {visibleArchived.length > 0 ? (
          <div>
            {visibleArchived.map((b) => renderRow(b, null))}
            {filteredAndSorted.dmca.length > 6 && (
              <div className="border-t border-white/[0.06] bg-[#0D1017] px-5 py-2.5 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllArchived((p) => !p)}
                  className="font-telemetry text-xs font-medium text-[#FF7AB4] hover:underline"
                >
                  {showAllArchived
                    ? 'Show fewer archived builds'
                    : `Show all ${filteredAndSorted.dmca.length} archived & DMCA builds`}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="px-5 py-6 text-center text-xs text-[#8B97AF]">
            No archived tombstones match your filter.
          </div>
        )}
      </div>
    </section>
  )
}
