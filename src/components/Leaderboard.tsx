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
  if (tag === 'NVIDIA') return 'border-[#EEFF99]/30 bg-[#EEFF99]/10 text-[#EEFF99]'
  if (tag === 'AMD') return 'border-[#FFB2C6]/35 bg-[#FFB2C6]/10 text-[#FFB2C6]'
  if (tag === 'Intel') return 'border-[#89F5E3]/30 bg-[#89F5E3]/10 text-[#89F5E3]'
  if (tag === 'Linux') return 'border-[#FFC596]/35 bg-[#FFC596]/10 text-[#FFC596]'
  return 'border-white/[0.14] bg-white/[0.05] text-[#E4E2F0]'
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

    const cardSurface =
      idx === 0
        ? 'rs-card-plum'
        : idx === 1
          ? 'rs-card-indigo'
          : 'rs-card-cobalt'

    const barClass =
      idx === 0
        ? 'rs-sunset-bar'
        : idx === 1
          ? 'rs-peach-bar'
          : 'rs-aqua-bar'

    // Classic stepped podium placement on desktop: #2 Left · #1 Center (Tallest) · #3 Right
    // On mobile (< md), stack in natural #1 -> #2 -> #3 order
    const slotOrderClass =
      idx === 0
        ? 'order-1 md:order-2 z-20'
        : idx === 1
          ? 'order-2 md:order-1 z-10'
          : 'order-3 md:order-3 z-10'

    const pedestalTopClass =
      idx === 0
        ? 'rs-pedestal-top-gold'
        : idx === 1
          ? 'rs-pedestal-top-silver'
          : 'rs-pedestal-top-aqua'

    const pedestalBodyClass =
      idx === 0
        ? 'rs-pedestal-body-gold h-[66px] md:h-[138px]'
        : idx === 1
          ? 'rs-pedestal-body-silver h-[56px] md:h-[96px]'
          : 'rs-pedestal-body-aqua h-[52px] md:h-[72px]'

    const pedestalTrimGradient =
      idx === 0
        ? 'from-[#FFDF80]/20 via-[#FFB2C6] to-[#E963C7]/20'
        : idx === 1
          ? 'from-[#B1A1E8]/15 via-[#E4E2F0]/85 to-[#B1A1E8]/15'
          : 'from-[#89F5E3]/15 via-[#89F5E3]/85 to-[#799FEC]/15'

    const pedestalRankLabel =
      idx === 0 ? 'CHAMPION' : idx === 1 ? 'RUNNER-UP' : '3RD PLACE'

    const pedestalNumColor =
      idx === 0
        ? 'text-[#FFF9CB]/85'
        : idx === 1
          ? 'text-[#D9D1F6]/75'
          : 'text-[#89F5E3]/75'

    return (
      <div
        key={build.id}
        className={`rs-podium-slot group relative flex flex-col items-center ${slotOrderClass}`}
      >
        {/* Subtle top spotlight halo for #1 Champion */}
        {idx === 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 left-1/2 h-24 w-4/5 -translate-x-1/2 rounded-full bg-gradient-to-b from-[#FFDF80]/22 via-[#FFB2C6]/12 to-transparent blur-2xl"
          />
        )}

        {/* Telemetry Card Seated Atop the Pedestal */}
        <article
          id={`build-row-${build.id}`}
          onClick={() => onToggleExpand(build.id)}
          className={`${cardSurface} podium-card relative z-20 -mb-2 flex w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] p-4 sm:p-5 ${
            idx === 0
              ? 'border-[#FFB2C6]/35 shadow-[0_26px_58px_-20px_rgba(0,0,0,0.95),0_0_32px_-12px_rgba(255,178,198,0.3)]'
              : ''
          } ${isExpanded ? 'ring-2 ring-[#FFB2C6]/75' : ''}`}
        >
          {/* Thin top Art Deco sunset hairline on #1 */}
          {idx === 0 && (
            <div
              aria-hidden="true"
              className="rs-sunset-bar pointer-events-none absolute inset-x-0 top-0 h-[3px]"
            />
          )}

          <div>
            {/* Top Row: Rockstar Pill Rank Badge + Star/Compare */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-telemetry text-[10px] font-bold uppercase tracking-wider ${
                  idx === 0
                    ? 'bg-[#FFB2C6] text-[#111117]'
                    : idx === 1
                      ? 'bg-[#B1A1E8]/22 text-[#E4E2F0]'
                      : 'bg-[#89F5E3]/16 text-[#89F5E3]'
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
                      ? 'bg-[#FFDF80]/18 text-[#FFDF80]'
                      : 'text-[#8A89A6] hover:bg-white/[0.08] hover:text-[#FFF9CB]'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#FFDF80]' : ''}`} />
                </button>
                <button
                  id={`row-compare-${build.id}`}
                  type="button"
                  disabled={!isCompared && compareIds.length >= 3}
                  onClick={() => onToggleCompare(build.id)}
                  className={`rounded-full p-1.5 transition-colors disabled:opacity-30 ${
                    isCompared
                      ? 'bg-[#FFB2C6]/20 text-[#FFB2C6]'
                      : 'text-[#8A89A6] hover:bg-white/[0.08] hover:text-[#FFF9CB]'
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

            {/* Identity + Big Warm Cream Art Deco Score */}
            <div className="mt-3.5 flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {build.avatarUrl ? (
                  <img
                    src={build.avatarUrl}
                    alt={build.name}
                    className={`h-10 w-10 shrink-0 rounded-2xl object-cover ${
                      idx === 0 ? 'ring-2 ring-[#FFDF80]/55' : 'ring-1 ring-white/20'
                    }`}
                  />
                ) : (
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2f2e52] font-artdeco text-lg font-bold text-[#FFF9CB]">
                    {build.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <h3 className="truncate font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
                    {build.name}
                  </h3>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {build.latestRelease?.tag && (
                      <span className="rounded-full bg-[#EEFF99]/16 px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#EEFF99]">
                        {build.latestRelease.tag}
                      </span>
                    )}
                    <span className="font-telemetry text-[10px] text-[#A6A5BD]">
                      {build.lastUpdatedLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="font-artdeco text-4xl font-extrabold leading-none text-[#FFF9CB]">
                  {score.toFixed(1)}
                  <span className="text-lg font-bold text-[#FFB2C6]">%</span>
                </div>
                <span className="font-telemetry text-[10px] text-[#B1A1E8]">
                  {eff.activeRtOn ? 'RT on' : 'RT off'}
                </span>
              </div>
            </div>

            {/* Repo link & Stars */}
            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#A6A5BD]">
              {build.repoUrl ? (
                <a
                  href={build.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex min-w-0 items-center gap-1 font-telemetry hover:text-[#FFF9CB]"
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
                <span className="shrink-0 font-telemetry text-[#FFDF80]">
                  ★ {formatStars(build.githubStars)}
                </span>
              )}
            </div>

            {/* 3-Metric Telemetry Block */}
            <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-2xl bg-[#0c0d1b]/82 p-2.5 text-center font-telemetry">
              <div>
                <p className="text-sm font-bold text-[#FFC596]">{eff.avgFps}</p>
                <p className="text-[10px] text-[#9A99B5]">3D FPS</p>
              </div>
              <div className="border-x border-white/[0.08]">
                <p className="text-sm font-bold text-[#FFF9CB]">
                  {eff.vramGb > 0 ? `${eff.vramGb}G` : '—'}
                </p>
                <p className="text-[10px] text-[#9A99B5]">VRAM</p>
              </div>
              <div>
                <p className="text-sm font-bold text-[#99FFAA]">
                  {build.crashesPerHour != null ? `${build.crashesPerHour.toFixed(2)}/h` : '—'}
                </p>
                <p className="text-[10px] text-[#9A99B5]">Crashes</p>
              </div>
            </div>

            {/* Hardware Pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {build.hardware.slice(0, 4).map((hw) => (
                <span
                  key={hw}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getHardwarePillStyle(hw)}`}
                >
                  {hw}
                </span>
              ))}
            </div>
          </div>

          {/* Sunset Progress Track & Drawer Hint */}
          <div className="mt-3.5 border-t border-white/[0.08] pt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className={`${barClass} h-full rounded-full`}
                style={{ width: `${Math.min(100, Math.max(4, score))}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between font-telemetry text-[10px] text-[#A6A5BD]">
              <span>{build.testersCount.toLocaleString()} testers</span>
              <span className={isExpanded ? 'text-[#FFB2C6]' : 'text-[#FFF9CB]/85'}>
                {isExpanded
                  ? 'Viewing details ▲'
                  : build.latestRelease
                    ? 'Changelog & splits ▼'
                    : 'Inspect splits ▼'}
              </span>
            </div>
          </div>
        </article>

        {/* 3D Cylindrical Showroom Pedestal Base */}
        <div
          aria-hidden="true"
          className={`relative mx-auto flex flex-col items-center ${
            idx === 0 ? 'w-[96%]' : 'w-[92%]'
          }`}
        >
          {/* Elliptical Top Disc with Glowing Metallic/Neon Rim */}
          <div
            className={`${pedestalTopClass} relative z-10 h-7 w-full rounded-[50%] transition-shadow duration-300`}
          >
            {/* Soft dark contact shadow cast by the card onto the plinth */}
            <div className="mx-auto mt-1 h-4 w-[78%] rounded-[50%] bg-black/55 blur-[4px]" />
          </div>

          {/* Vertical Metallic Cylinder Column */}
          <div
            className={`${pedestalBodyClass} relative -mt-3.5 flex w-full flex-col items-center justify-center overflow-hidden rounded-b-[16px] border-x border-white/[0.08] md:rounded-b-none`}
          >
            {/* Secondary Glowing Rim Accent Line */}
            <div
              className={`absolute inset-x-0 top-3.5 h-[2px] bg-gradient-to-r ${pedestalTrimGradient} opacity-85`}
            />

            {/* Subtle Vertical Cylindrical Highlight Band */}
            <div className="pointer-events-none absolute inset-y-0 left-[24%] w-10 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

            {/* Embossed Art Deco Rank Plaque */}
            <div className="relative z-10 flex flex-col items-center pt-3.5 text-center leading-none">
              <span
                className={`font-artdeco font-extrabold tracking-[0.06em] ${pedestalNumColor} ${
                  idx === 0 ? 'text-4xl md:text-[54px]' : 'text-3xl md:text-[34px]'
                }`}
              >
                0{idx + 1}
              </span>
              <span className="mt-0.5 hidden font-telemetry text-[9px] font-semibold uppercase tracking-[0.26em] text-white/50 md:block">
                {pedestalRankLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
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

    const surfaceClass = isDmca ? 'rs-card-rose opacity-85' : 'rs-card-indigo'
    const barFillClass = isDmca
      ? 'rs-rose-bar'
      : isUnverified
        ? 'rs-peach-bar'
        : 'rs-sunset-bar'

    return (
      <article
        key={build.id}
        id={`build-row-${build.id}`}
        className={`${surfaceClass} rounded-[22px] p-4 sm:p-5 transition-all ${
          isExpanded ? 'ring-2 ring-[#FFB2C6]/50' : 'hover:border-[#FFB2C6]/30'
        }`}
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
              <span className="w-8 shrink-0 text-center font-artdeco text-lg font-bold text-[#B1A1E8]">
                {rankNumber !== null ? `#${String(rankNumber).padStart(2, '0')}` : isDmca ? 'RIP' : 'NEW'}
              </span>

              {build.avatarUrl ? (
                <img
                  src={build.avatarUrl}
                  alt={build.name}
                  className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
                />
              ) : (
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2f2e52] font-artdeco text-base font-bold text-[#FFF9CB]">
                  {build.name.slice(0, 2).toUpperCase()}
                </span>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    className={`font-artdeco text-xl font-bold ${
                      isDmca
                        ? 'text-[#D6B0C2] line-through decoration-[#F4717C]/70'
                        : 'text-[#FFF9CB]'
                    }`}
                  >
                    {build.name}
                  </h3>
                  {build.latestRelease?.tag && (
                    <span className="rounded-full bg-[#EEFF99]/14 px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#EEFF99]">
                      {build.latestRelease.tag}
                    </span>
                  )}
                  <span className="font-telemetry text-[11px] text-[#8E8DA8]">
                    {build.lastUpdatedLabel}
                  </span>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-2 font-telemetry text-[11px] text-[#A6A5BD]">
                  {build.repoUrl ? (
                    <a
                      href={build.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 hover:text-[#FFF9CB]"
                    >
                      <span>{build.repoSlug}</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                    </a>
                  ) : (
                    <span>{build.repoSlug || 'No public repo'}</span>
                  )}
                  {build.githubStars != null && build.githubStars > 0 && (
                    <span className="text-[#FFDF80]">★ {formatStars(build.githubStars)}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="hidden items-center gap-3 font-telemetry text-xs md:flex">
                <span className="font-bold text-[#FFC596]">
                  {eff.avgFps > 0 ? `${eff.avgFps} FPS` : '0 FPS'}
                </span>
                {eff.vramGb > 0 && (
                  <span className="text-[#E4E2F0]">{eff.vramGb.toFixed(1)} GB</span>
                )}
                <span className="inline-flex items-center gap-1 text-[#A6A5BD]">
                  <Users className="h-3 w-3" />
                  {build.testersCount.toLocaleString()}
                </span>
                {build.crashesPerHour != null && build.crashesPerHour > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#99FFAA]">
                    <Zap className="h-3 w-3" />
                    {build.crashesPerHour.toFixed(2)}/h
                  </span>
                )}
              </div>

              <div className="text-right">
                <span className="font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
                  {score.toFixed(1)}
                  <span className="text-sm font-bold text-[#FFB2C6]">%</span>
                </span>
                <p className="font-telemetry text-[10px] text-[#A6A5BD]">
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
                      ? 'bg-[#FFDF80]/18 text-[#FFDF80]'
                      : 'text-[#8A89A6] hover:bg-white/[0.08] hover:text-[#FFF9CB]'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#FFDF80]' : ''}`} />
                </button>
                <button
                  id={`row-compare-${build.id}`}
                  type="button"
                  disabled={!isCompared && compareIds.length >= 3}
                  onClick={() => onToggleCompare(build.id)}
                  className={`rounded-full p-1.5 transition-colors disabled:opacity-30 ${
                    isCompared
                      ? 'bg-[#FFB2C6]/20 text-[#FFB2C6]'
                      : 'text-[#8A89A6] hover:bg-white/[0.08] hover:text-[#FFF9CB]'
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
                  className="rounded-full p-1.5 text-[#8A89A6] hover:bg-white/[0.08] hover:text-[#FFF9CB]"
                >
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[#FFB2C6]" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pl-0 sm:pl-11">
            <div className="flex flex-wrap items-center gap-1.5">
              {build.hardware.slice(0, 5).map((hw) => (
                <span
                  key={hw}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getHardwarePillStyle(hw)}`}
                >
                  {hw}
                </span>
              ))}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08] sm:w-56">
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
      {/* Rockstar Editorial Header */}
      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.2em] text-[#B1A1E8]">
            ONLY IN LEONIDA · LIVE STANDINGS
          </p>
          <h2 className="mt-1 font-artdeco text-4xl font-extrabold text-[#FFF9CB] sm:text-[42px]">
            Active PC Ports
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="toggle-render-upscaled"
            type="button"
            onClick={() => onToggleUpscaled(!upscaled)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              upscaled
                ? 'border-[#EEFF99]/50 bg-[#EEFF99]/16 text-[#EEFF99]'
                : 'border-white/[0.12] bg-[#18182d] text-[#B8B6CE] hover:text-[#FFF9CB]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>{upscaled ? 'FG Est. On' : 'Native FPS'}</span>
          </button>

          <div className="relative w-48 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A89A6]" />
            <input
              id="leaderboard-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ports or tags…"
              className="w-full rounded-full border border-white/[0.12] bg-[#18182d] py-1.5 pr-8 pl-9 text-xs text-[#F5F5F7] placeholder-[#8A89A6] focus:border-[#FFB2C6]/60 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8A89A6] hover:text-[#FFF9CB]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Single-Line Rockstar Pill Filter Deck */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex shrink-0 rounded-full border border-white/[0.1] bg-[#18182d] p-1">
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
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                rtMode === opt.id
                  ? 'bg-[#FFB2C6] text-[#111117]'
                  : 'text-[#B8B6CE] hover:text-[#FFF9CB]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/[0.1] bg-[#18182d] px-2.5 py-1">
          <span className="px-1.5 text-[11px] text-[#8A89A6]">Runs on</span>
          {HARDWARE_PILLS.map((pill) => {
            const active = selectedHardware.includes(pill.tag)
            return (
              <button
                key={pill.tag}
                id={`filter-pill-${pill.tag.toLowerCase()}`}
                type="button"
                onClick={() => toggleHardwareTag(pill.tag)}
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#FFF9CB] text-[#111117]'
                    : 'text-[#C5C3DC] hover:bg-white/[0.06] hover:text-[#FFF9CB]'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        <div className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#18182d] px-3.5 py-1.5 text-xs">
          <span className="text-[#8A89A6]">Sort</span>
          <select
            id="leaderboard-sort-select"
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-transparent font-semibold text-[#FFF9CB] focus:outline-none"
          >
            <option value="score" className="bg-[#18182d] text-[#F5F5F7]">
              Progress
            </option>
            <option value="fps3d" className="bg-[#18182d] text-[#F5F5F7]">
              3D FPS
            </option>
            <option value="vram" className="bg-[#18182d] text-[#F5F5F7]">
              Lowest VRAM
            </option>
            <option value="updated" className="bg-[#18182d] text-[#F5F5F7]">
              Latest release
            </option>
          </select>
        </div>

        {(selectedHardware.length > 0 || search) && (
          <button
            id="clear-leaderboard-filters-btn"
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFB2C6] hover:text-[#FFF9CB]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* VICE CITY ARCHITECTURAL 3D SHOWROOM PODIUM */}
      {showPodiumLayout && (
        <div className="space-y-4">
          <div className="rs-podium-stage relative overflow-hidden rounded-[28px] px-4 pt-6 pb-5 sm:px-7 sm:pt-8 md:pb-0">
            {/* Overhead Vice City Sunset Spotlight Beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#FFB2C6]/16 via-[#FFDF80]/7 to-transparent blur-3xl"
            />

            {/* Left Architectural Perspective Wing Wall (mirrors dark showroom reference) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 500"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-y-0 left-0 hidden h-full w-24 md:block lg:w-36"
            >
              <defs>
                <linearGradient id="rsWingLeftOuter" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1b1b30" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#0f1020" stopOpacity="0.2" />
                </linearGradient>
                <linearGradient id="rsWingLeftInner" x1="0%" y1="0%" x2="100%" y2="10%">
                  <stop offset="0%" stopColor="#262542" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="#16162b" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#0d0e1c" stopOpacity="0.65" />
                </linearGradient>
                <linearGradient id="rsWingTrimL" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFB2C6" stopOpacity="0.5" />
                  <stop offset="55%" stopColor="#B1A1E8" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#111117" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Outer double-slab edge */}
              <polygon points="0,48 16,58 16,500 0,500" fill="url(#rsWingLeftOuter)" />
              <line x1="16" y1="58" x2="16" y2="500" stroke="url(#rsWingTrimL)" strokeWidth="1.5" />
              {/* Main angled wall receding inward */}
              <polygon points="28,62 152,138 152,500 28,500" fill="url(#rsWingLeftInner)" />
              <line x1="28" y1="62" x2="28" y2="500" stroke="url(#rsWingTrimL)" strokeWidth="1.5" />
              <line x1="28" y1="62" x2="152" y2="138" stroke="rgba(255,249,203,0.16)" strokeWidth="1.2" />
            </svg>

            {/* Right Architectural Perspective Wing Wall */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 500"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-24 md:block lg:w-36"
            >
              <defs>
                <linearGradient id="rsWingRightOuter" x1="100%" y1="0%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#1b1b30" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#0f1020" stopOpacity="0.2" />
                </linearGradient>
                <linearGradient id="rsWingRightInner" x1="100%" y1="0%" x2="0%" y2="10%">
                  <stop offset="0%" stopColor="#262542" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="#16162b" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#0d0e1c" stopOpacity="0.65" />
                </linearGradient>
                <linearGradient id="rsWingTrimR" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#89F5E3" stopOpacity="0.45" />
                  <stop offset="55%" stopColor="#B1A1E8" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#111117" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Outer double-slab edge */}
              <polygon points="180,48 164,58 164,500 180,500" fill="url(#rsWingRightOuter)" />
              <line x1="164" y1="58" x2="164" y2="500" stroke="url(#rsWingTrimR)" strokeWidth="1.5" />
              {/* Main angled wall receding inward */}
              <polygon points="152,62 28,138 28,500 152,500" fill="url(#rsWingRightInner)" />
              <line x1="152" y1="62" x2="152" y2="500" stroke="url(#rsWingTrimR)" strokeWidth="1.5" />
              <line x1="152" y1="62" x2="28" y2="138" stroke="rgba(255,249,203,0.16)" strokeWidth="1.2" />
            </svg>

            {/* Stage Top Eyebrow */}
            <div className="relative z-10 mb-5 flex items-center justify-center gap-3 text-center">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#FFB2C6]/60 sm:w-14" />
              <span className="font-telemetry text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFF9CB]/80">
                Leonida Top 3 Podium · Live Standings
              </span>
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#FFB2C6]/60 sm:w-14" />
            </div>

            {/* Stepped 3-Pedestal Stage Grid: #2 Left · #1 Center (Tallest) · #3 Right */}
            <div className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-end gap-6 md:grid-cols-3 md:gap-4 lg:gap-5">
              {podiumBuilds.map((b, idx) => renderPodiumCard(b, idx))}
            </div>

            {/* Subtle Showroom Floor Horizon Reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none relative z-20 hidden h-[2px] w-full bg-gradient-to-r from-transparent via-[#FFB2C6]/45 to-transparent md:block"
            />
          </div>

          {expandedPodiumBuild && (
            <div className="rs-card-indigo rounded-[24px] px-5 pb-5 pt-1 ring-1 ring-[#FFB2C6]/35">
              <div className="flex items-center justify-between pt-3 text-xs text-[#A6A5BD]">
                <span className="font-artdeco text-xl font-bold text-[#FFF9CB]">
                  {expandedPodiumBuild.name} — Release Notes &amp; Lab Breakdown
                </span>
                <button
                  type="button"
                  onClick={() => onToggleExpand(expandedPodiumBuild.id)}
                  className="inline-flex items-center gap-1 font-telemetry text-[11px] font-semibold text-[#FFB2C6] hover:text-[#FFF9CB]"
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

      {/* RANKED CONTENDERS */}
      {contenderBuilds.length > 0 ? (
        <div className="space-y-2.5">
          {showPodiumLayout && (
            <p className="pt-2 font-telemetry text-[10px] font-bold uppercase tracking-[0.18em] text-[#B1A1E8]">
              RANKED CONTENDERS (#4 – #{filteredAndSorted.verified.length})
            </p>
          )}
          {contenderBuilds.map((b, idx) =>
            renderRowCard(b, showPodiumLayout ? idx + 4 : idx + 1),
          )}
        </div>
      ) : (
        !showPodiumLayout && (
          <div className="rs-card-indigo rounded-[24px] p-8 text-center text-sm text-[#A6A5BD]">
            No ranked builds match your active filters.
          </div>
        )
      )}

      {/* COLLAPSIBLE EARLY LAB / QUARANTINE */}
      <div className="rs-card-indigo overflow-hidden rounded-[22px]">
        <button
          id="toggle-quarantined-section-btn"
          type="button"
          onClick={() => setShowQuarantined((p) => !p)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#FFDF80]" />
            <span className="font-artdeco text-xl font-bold text-[#FFF9CB]">
              Early Lab Builds &amp; Quarantine
            </span>
            <span className="rounded-full bg-[#FFDF80]/16 px-2.5 py-0.5 font-telemetry text-[11px] font-semibold text-[#FFDF80]">
              {filteredAndSorted.unverified.length} builds · &lt;{VERIFIED_TESTER_THRESHOLD} testers
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-telemetry text-xs text-[#A6A5BD]">
            <span>{showQuarantined ? 'Hide' : 'Show'}</span>
            {showQuarantined ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showQuarantined && (
          <div className="space-y-2.5 border-t border-white/[0.08] p-4">
            {filteredAndSorted.unverified.map((b) => renderRowCard(b, null))}
          </div>
        )}
      </div>

      {/* COLLAPSIBLE DMCA TOMBSTONES & ARCHIVED (Rockstar Deep Rose Card) */}
      <div className="rs-card-rose overflow-hidden rounded-[22px]">
        <button
          id="toggle-archived-section-btn"
          type="button"
          onClick={() => setShowArchived((p) => !p)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Skull className="h-4 w-4 text-[#FFB2C6]" />
            <span className="font-artdeco text-xl font-bold text-[#FFF9CB]">
              DMCA Tombstones &amp; Retired Builds
            </span>
            <span className="rounded-full bg-[#FFB2C6]/18 px-2.5 py-0.5 font-telemetry text-[11px] font-semibold text-[#FFB2C6]">
              {filteredAndSorted.dmca.length} archived
            </span>
            <span className="hidden font-telemetry text-[11px] text-[#B89BB0] sm:inline">
              VIctory-NVIDIA · Belobug · Leonida · VIctory…
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-telemetry text-xs text-[#C8AFC0]">
            <span>{showArchived ? 'Hide' : 'Show'}</span>
            {showArchived ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showArchived && (
          <div className="space-y-2.5 border-t border-white/[0.08] p-4">
            {filteredAndSorted.dmca.map((b) => renderRowCard(b, null))}
          </div>
        )}
      </div>
    </section>
  )
}
