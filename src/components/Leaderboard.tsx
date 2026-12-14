import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  ExternalLink,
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
  if (tag === 'NVIDIA') return 'border-[#84CC16]/30 bg-[#84CC16]/10 text-[#BEF264]'
  if (tag === 'AMD') return 'border-[#FF3D7F]/30 bg-[#FF3D7F]/10 text-[#FF8CB9]'
  if (tag === 'Intel') return 'border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#7DD3FC]'
  if (tag === 'Linux') return 'border-[#FF9E44]/30 bg-[#FF9E44]/10 text-[#FCD34D]'
  return 'border-white/[0.1] bg-white/[0.04] text-[#CBD5E7]'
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

  const showPodiumLayout =
    filteredAndSorted.verified.length >= 3 &&
    search.trim() === '' &&
    selectedHardware.length === 0

  const podiumBuilds = showPodiumLayout
    ? filteredAndSorted.verified.slice(0, 3)
    : []
  const contenderBuilds = showPodiumLayout
    ? filteredAndSorted.verified.slice(3)
    : filteredAndSorted.verified

  const expandedPodiumBuild =
    podiumBuilds.find((b) => b.id === expandedBuildId) ?? null

  const renderPodiumCard = (build: PortBuild, idx: number) => {
    const score = getBuildPlayabilityScore(build, rtMode)
    const eff = getEffectiveTelemetry(build, rtMode, upscaled)
    const isExpanded = expandedBuildId === build.id
    const isStarred = starredIds.has(build.id)
    const isCompared = compareIds.includes(build.id)

    const topStripe =
      idx === 0
        ? 'vice-bar-fill'
        : idx === 1
          ? 'vice-bar-fill-silver'
          : 'vice-bar-fill-amber'

    return (
      <article
        key={build.id}
        id={`build-row-${build.id}`}
        onClick={() => onToggleExpand(build.id)}
        className={`telemetry-card podium-card relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-5 ${
          isExpanded ? 'ring-1 ring-[#00F0FF]/50' : ''
        }`}
      >
        {/* Signature Top Accent Hairline */}
        <div className={`absolute top-0 right-0 left-0 h-[3px] ${topStripe}`} />

        <div>
          {/* Top Row: Rank Badge + Quick Actions */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-telemetry text-[10px] font-bold uppercase tracking-wider ${
                idx === 0
                  ? 'bg-[#FF9E44]/14 text-[#FF9E44]'
                  : idx === 1
                    ? 'bg-[#00F0FF]/12 text-[#00F0FF]'
                    : 'bg-white/[0.07] text-[#CBD5E7]'
              }`}
            >
              {idx === 0 && <Crown className="h-3 w-3" />}
              {idx === 0 ? '#01 Leader' : `#0${idx + 1}`}
            </span>

            <div
              className="flex items-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                id={`row-star-${build.id}`}
                type="button"
                title={isStarred ? 'Remove from Watchlist' : 'Star to Watchlist'}
                onClick={() => onToggleStar(build)}
                className={`rounded-full p-1.5 transition-colors ${
                  isStarred
                    ? 'bg-[#00F0FF]/15 text-[#00F0FF]'
                    : 'text-[#6B778F] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#00F0FF]' : ''}`} />
              </button>
              <button
                id={`row-compare-${build.id}`}
                type="button"
                disabled={!isCompared && compareIds.length >= 3}
                onClick={() => onToggleCompare(build.id)}
                className={`rounded-full p-1.5 transition-colors disabled:opacity-30 ${
                  isCompared
                    ? 'bg-[#FF3D7F]/18 text-[#FF8CB9]'
                    : 'text-[#6B778F] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {isCompared ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <GitCompareArrows className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Identity: Avatar + Name + Release Tag + Big Score */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {build.avatarUrl ? (
                <img
                  src={build.avatarUrl}
                  alt={build.name}
                  className="h-11 w-11 shrink-0 rounded-2xl object-cover ring-1 ring-white/15"
                />
              ) : (
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#192033] font-display text-sm font-bold text-[#00F0FF] ring-1 ring-white/10">
                  {build.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate font-display text-lg font-bold text-[#FFFFFF]">
                    {build.name}
                  </h3>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  {build.latestRelease?.tag && (
                    <span className="rounded bg-[#10E3B4]/14 px-1.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#6EE7B7]">
                      {build.latestRelease.tag}
                    </span>
                  )}
                  <span className="font-telemetry text-[10px] text-[#7D89A1]">
                    {build.lastUpdatedLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div className="font-display text-3xl font-bold leading-none text-[#FFFFFF]">
                {score.toFixed(1)}
                <span className="text-sm font-medium text-[#00F0FF]">%</span>
              </div>
              <span className="font-telemetry text-[10px] text-[#8B97AF]">
                {eff.activeRtOn ? 'RT on' : 'RT off'}
              </span>
            </div>
          </div>

          {/* Repo link */}
          <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[#7D89A1]">
            {build.repoUrl ? (
              <a
                href={build.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex min-w-0 items-center gap-1 font-telemetry hover:text-[#00F0FF]"
              >
                <span className="truncate">{build.repoSlug}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
              </a>
            ) : (
              <span className="truncate font-telemetry">
                {build.repoSlug || 'No public repo'}
              </span>
            )}
            {build.githubStars != null && build.githubStars > 0 && (
              <span className="shrink-0 font-telemetry text-[#FBBF24]">
                ★ {formatStars(build.githubStars)}
              </span>
            )}
          </div>

          {/* 3-Stat Telemetry Strip */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#0A0D16]/90 p-2.5 text-center font-telemetry">
            <div>
              <p className="text-sm font-bold text-[#00F0FF]">{eff.avgFps}</p>
              <p className="text-[10px] text-[#7D89A1]">3D FPS</p>
            </div>
            <div className="border-x border-white/[0.06]">
              <p className="text-sm font-bold text-[#F0F4FA]">
                {eff.vramGb > 0 ? `${eff.vramGb}G` : '—'}
              </p>
              <p className="text-[10px] text-[#7D89A1]">VRAM</p>
            </div>
            <div>
              <p className="text-sm font-bold text-[#10E3B4]">
                {build.crashesPerHour != null ? `${build.crashesPerHour.toFixed(2)}/h` : '—'}
              </p>
              <p className="text-[10px] text-[#7D89A1]">Crashes</p>
            </div>
          </div>

          {/* Hardware Pills */}
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {build.hardware.slice(0, 4).map((hw) => (
              <span
                key={hw}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getHardwarePillStyle(hw)}`}
              >
                {hw}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Progress Bar & Drawer Hint */}
        <div className="mt-4 pt-3 border-t border-white/[0.06]">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={`${topStripe} h-full rounded-full`}
              style={{ width: `${Math.min(100, Math.max(4, score))}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-telemetry text-[10px] text-[#7D89A1]">
            <span>{build.testersCount.toLocaleString()} testers</span>
            <span className={isExpanded ? 'text-[#00F0FF]' : 'text-[#929EB6]'}>
              {isExpanded
                ? 'Viewing details ▲'
                : build.latestRelease
                  ? 'Changelog & splits ▼'
                  : 'Inspect splits ▼'}
            </span>
          </div>
        </div>
      </article>
    )
  }

  const renderRowCard = (build: PortBuild, rankNumber: number | null) => {
    const score = getBuildPlayabilityScore(build, rtMode)
    const eff = getEffectiveTelemetry(build, rtMode, upscaled)
    const isExpanded = expandedBuildId === build.id
    const isStarred = starredIds.has(build.id)
    const isCompared = compareIds.includes(build.id)
    const isDmca = build.tier === 'dmca'
    const isUnverified = build.tier === 'unverified'

    const barFillClass = isDmca
      ? 'vice-bar-fill-dmca'
      : isUnverified
        ? 'vice-bar-fill-amber'
        : 'vice-bar-fill'

    return (
      <article
        key={build.id}
        id={`build-row-${build.id}`}
        className={`telemetry-card rounded-2xl p-4 sm:p-5 transition-colors ${
          isExpanded ? 'border-[#00F0FF]/40' : 'hover:border-white/[0.14]'
        } ${isDmca ? 'opacity-80' : ''}`}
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
          className="cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-7 shrink-0 text-center font-telemetry text-xs font-bold text-[#7D89A1]">
                {rankNumber !== null ? `#${String(rankNumber).padStart(2, '0')}` : isDmca ? 'RIP' : 'NEW'}
              </span>

              {build.avatarUrl ? (
                <img
                  src={build.avatarUrl}
                  alt={build.name}
                  className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
                />
              ) : (
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#192033] font-display text-xs font-bold text-[#00F0FF]">
                  {build.name.slice(0, 2).toUpperCase()}
                </span>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    className={`font-display text-base font-bold ${
                      isDmca
                        ? 'text-[#C2A6B4] line-through decoration-[#FF3D7F]/60'
                        : 'text-[#F5F8FD]'
                    }`}
                  >
                    {build.name}
                  </h3>
                  {build.latestRelease?.tag && (
                    <span className="rounded bg-[#10E3B4]/12 px-1.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#6EE7B7]">
                      {build.latestRelease.tag}
                    </span>
                  )}
                  <span className="font-telemetry text-[11px] text-[#6B778F]">
                    {build.lastUpdatedLabel}
                  </span>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-2 font-telemetry text-[11px] text-[#7D89A1]">
                  {build.repoUrl ? (
                    <a
                      href={build.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 hover:text-[#00F0FF]"
                    >
                      <span>{build.repoSlug}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                    </a>
                  ) : (
                    <span>{build.repoSlug || 'No public repo'}</span>
                  )}
                  {build.githubStars != null && build.githubStars > 0 && (
                    <span className="text-[#FBBF24]">★ {formatStars(build.githubStars)}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="hidden items-center gap-3 font-telemetry text-xs md:flex">
                <span className="font-semibold text-[#00F0FF]">
                  {eff.avgFps > 0 ? `${eff.avgFps} FPS` : '0 FPS'}
                </span>
                {eff.vramGb > 0 && (
                  <span className="text-[#CBD5E7]">{eff.vramGb.toFixed(1)} GB</span>
                )}
                <span className="inline-flex items-center gap-1 text-[#8B97AF]">
                  <Users className="h-3 w-3" />
                  {build.testersCount.toLocaleString()}
                </span>
                {build.crashesPerHour != null && build.crashesPerHour > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#34D399]">
                    <Zap className="h-3 w-3" />
                    {build.crashesPerHour.toFixed(2)}/h
                  </span>
                )}
              </div>

              <div className="text-right">
                <span className="font-display text-xl font-bold text-[#FFFFFF]">
                  {score.toFixed(1)}
                  <span className="text-xs font-medium text-[#7D89A1]">%</span>
                </span>
                <p className="font-telemetry text-[10px] text-[#7D89A1]">
                  {eff.activeRtOn ? 'RT on' : 'RT off'}
                </p>
              </div>

              <div
                className="hidden items-center gap-1 sm:flex"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  id={`row-star-${build.id}`}
                  type="button"
                  onClick={() => onToggleStar(build)}
                  className={`rounded-full p-1.5 transition-colors ${
                    isStarred
                      ? 'bg-[#00F0FF]/15 text-[#00F0FF]'
                      : 'text-[#6B778F] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#00F0FF]' : ''}`} />
                </button>
                <button
                  id={`row-compare-${build.id}`}
                  type="button"
                  disabled={!isCompared && compareIds.length >= 3}
                  onClick={() => onToggleCompare(build.id)}
                  className={`rounded-full p-1.5 transition-colors disabled:opacity-30 ${
                    isCompared
                      ? 'bg-[#FF3D7F]/18 text-[#FF8CB9]'
                      : 'text-[#6B778F] hover:bg-white/[0.06] hover:text-white'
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
                    <ChevronUp className="h-4 w-4 text-[#00F0FF]" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pl-0 sm:pl-10">
            <div className="flex flex-wrap items-center gap-1.5">
              {build.hardware.slice(0, 5).map((hw) => (
                <span
                  key={hw}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${getHardwarePillStyle(hw)}`}
                >
                  {hw}
                </span>
              ))}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06] sm:w-56">
              <div
                className={`${barFillClass} h-full rounded-full`}
                style={{ width: `${Math.min(100, Math.max(2, score))}%` }}
              />
            </div>
          </div>
        </div>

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
    <section aria-label="Active PC ports leaderboard" className="space-y-5">
      {/* Header + Search */}
      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-telemetry text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF9E44]">
            COMMUNITY BENCHMARK STANDINGS
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Active PC ports
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="toggle-render-upscaled"
            type="button"
            onClick={() => onToggleUpscaled(!upscaled)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
              upscaled
                ? 'border-[#00F0FF]/40 bg-[#00F0FF]/14 text-[#00F0FF]'
                : 'border-white/[0.08] bg-[#10131C] text-[#8F9BB3] hover:text-white'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>{upscaled ? 'FG Est. On' : 'Native FPS'}</span>
          </button>

          <div className="relative w-48 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B778F]" />
            <input
              id="leaderboard-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ports or tags…"
              className="w-full rounded-xl border border-white/[0.08] bg-[#10131C] py-1.5 pr-7 pl-8 text-xs text-[#F0F4FA] placeholder-[#5F6B84] focus:border-[#00F0FF]/45 focus:outline-none"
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

      {/* Crisp Single-Line Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex shrink-0 rounded-xl border border-white/[0.08] bg-[#10131C] p-1">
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
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                rtMode === opt.id
                  ? 'bg-white/[0.12] text-[#FFFFFF]'
                  : 'text-[#8F9BB3] hover:text-[#E2E9F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#10131C] px-2 py-1">
          <span className="px-1.5 text-[11px] text-[#6B778F]">Runs on</span>
          {HARDWARE_PILLS.map((pill) => {
            const active = selectedHardware.includes(pill.tag)
            return (
              <button
                key={pill.tag}
                id={`filter-pill-${pill.tag.toLowerCase()}`}
                type="button"
                onClick={() => toggleHardwareTag(pill.tag)}
                className={`rounded-lg px-2 py-0.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#00F0FF]/15 text-[#00F0FF] ring-1 ring-[#00F0FF]/40'
                    : 'text-[#9AA6BE] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        <div className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#10131C] px-3 py-1.5 text-xs">
          <span className="text-[#6B778F]">Sort</span>
          <select
            id="leaderboard-sort-select"
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-transparent font-medium text-[#F0F4FA] focus:outline-none"
          >
            <option value="score" className="bg-[#10131C]">
              Progress
            </option>
            <option value="fps3d" className="bg-[#10131C]">
              3D FPS
            </option>
            <option value="vram" className="bg-[#10131C]">
              Lowest VRAM
            </option>
            <option value="updated" className="bg-[#10131C]">
              Latest release
            </option>
          </select>
        </div>

        {(selectedHardware.length > 0 || search) && (
          <button
            id="clear-leaderboard-filters-btn"
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#FF8CB9] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* FLAGSHIP 3-COLUMN PODIUM SHOWCASE */}
      {showPodiumLayout && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {podiumBuilds.map((b, idx) => renderPodiumCard(b, idx))}
          </div>

          {/* Full-width Expanded Drawer for whichever Podium Card is selected */}
          {expandedPodiumBuild && (
            <div className="telemetry-card rounded-2xl px-5 pb-5 pt-1 border-[#00F0FF]/35">
              <div className="flex items-center justify-between pt-3 text-xs text-[#8F9BB3]">
                <span className="font-display font-bold text-[#F5F8FD]">
                  {expandedPodiumBuild.name} — Release Notes &amp; Lab Breakdown
                </span>
                <button
                  type="button"
                  onClick={() => onToggleExpand(expandedPodiumBuild.id)}
                  className="inline-flex items-center gap-1 font-telemetry text-[11px] text-[#00F0FF] hover:underline"
                >
                  <span>Close</span>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <BuildDetailDrawer
                build={expandedPodiumBuild}
                allBuilds={builds}
                rtMode={rtMode}
                isStarred={starredIds.has(expandedPodiumBuild.id)}
                isCompared={compareIds.includes(expandedPodiumBuild.id)}
                compareFull={compareIds.length >= 3}
                onToggleStar={onToggleStar}
                onToggleCompare={onToggleCompare}
                onLogReport={onLogReport}
                onSelectSuccessor={(succId) => onToggleExpand(succId)}
              />
            </div>
          )}
        </div>
      )}

      {/* REMAINING RANKED CONTENDERS */}
      {contenderBuilds.length > 0 ? (
        <div className="space-y-2.5">
          {showPodiumLayout && (
            <p className="pt-1 font-telemetry text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B778F]">
              RANKED CONTENDERS (#4 – #{filteredAndSorted.verified.length})
            </p>
          )}
          {contenderBuilds.map((b, idx) =>
            renderRowCard(b, showPodiumLayout ? idx + 4 : idx + 1),
          )}
        </div>
      ) : (
        !showPodiumLayout && (
          <div className="telemetry-card rounded-2xl p-8 text-center text-sm text-[#8F9BB3]">
            No ranked builds match your active filters.
          </div>
        )
      )}

      {/* COLLAPSIBLE EARLY LAB / QUARANTINE */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0D1018]">
        <button
          id="toggle-quarantined-section-btn"
          type="button"
          onClick={() => setShowQuarantined((p) => !p)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#FF9E44]" />
            <span className="font-display text-sm font-bold text-[#F1F5FB]">
              Early Lab Builds &amp; Quarantine
            </span>
            <span className="rounded-full bg-[#FF9E44]/14 px-2.5 py-0.5 font-telemetry text-[11px] font-semibold text-[#FCD34D]">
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
          <div className="space-y-2.5 border-t border-white/[0.06] p-4">
            {filteredAndSorted.unverified.map((b) => renderRowCard(b, null))}
          </div>
        )}
      </div>

      {/* COLLAPSIBLE DMCA TOMBSTONES & ARCHIVED */}
      <div className="rounded-2xl border border-white/[0.07] bg-[#0D1018]">
        <button
          id="toggle-archived-section-btn"
          type="button"
          onClick={() => setShowArchived((p) => !p)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Skull className="h-4 w-4 text-[#FF3D7F]" />
            <span className="font-display text-sm font-bold text-[#F1F5FB]">
              DMCA Tombstones &amp; Retired Builds
            </span>
            <span className="rounded-full bg-[#FF3D7F]/14 px-2.5 py-0.5 font-telemetry text-[11px] font-semibold text-[#FF8CB9]">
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
          <div className="space-y-2.5 border-t border-white/[0.06] p-4">
            {filteredAndSorted.dmca.map((b) => renderRowCard(b, null))}
          </div>
        )}
      </div>
    </section>
  )
}
