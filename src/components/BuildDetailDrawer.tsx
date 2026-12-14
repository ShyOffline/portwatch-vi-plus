import {
  AlertTriangle,
  ArrowUpRight,
  Bug,
  Check,
  Clock,
  Cpu,
  ExternalLink,
  GitCompareArrows,
  HardDrive,
  PlusCircle,
  ShieldOff,
  Star,
  Users,
} from 'lucide-react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SCORE_WEIGHTS, getBuildPlayabilityScore } from '../data/builds'
import type { PortBuild, SubMetrics } from '../types/telemetry'

interface BuildDetailDrawerProps {
  build: PortBuild
  allBuilds: PortBuild[]
  rtOn: boolean
  isStarred: boolean
  isCompared: boolean
  compareFull: boolean
  onToggleStar: (build: PortBuild) => void
  onToggleCompare: (buildId: string) => void
  onLogReport: (buildId: string) => void
  onSelectSuccessor: (buildId: string) => void
}

const BUG_CATEGORY_STYLES: Record<string, string> = {
  GFX: 'bg-[#00F0FF]/12 text-[#00F0FF] border-[#00F0FF]/25',
  MEM: 'bg-[#F59E0B]/12 text-[#FBBF24] border-[#F59E0B]/25',
  CRASH: 'bg-[#FF2A85]/12 text-[#FF6AA8] border-[#FF2A85]/25',
  AUDIO: 'bg-white/[0.08] text-[#C4CFE2] border-white/[0.15]',
  SAVE: 'bg-[#F59E0B]/12 text-[#FBBF24] border-[#F59E0B]/25',
  SEC: 'bg-[#FF2A85]/20 text-[#FF8CB9] border-[#FF2A85]/40',
  INFO: 'bg-white/[0.06] text-[#A8B4CA] border-white/[0.12]',
}

export function BuildDetailDrawer({
  build,
  allBuilds,
  rtOn,
  isStarred,
  isCompared,
  compareFull,
  onToggleStar,
  onToggleCompare,
  onLogReport,
  onSelectSuccessor,
}: BuildDetailDrawerProps) {
  const score = getBuildPlayabilityScore(build, rtOn)
  const metricKeys = Object.keys(SCORE_WEIGHTS) as (keyof SubMetrics)[]
  const featureEntries = build.visualFeatures
    ? Object.entries(build.visualFeatures).filter(([, v]) => typeof v === 'number')
    : []
  const vendorEntries = build.byVendor ? Object.entries(build.byVendor) : []
  const osEntries = build.byOs ? Object.entries(build.byOs) : []

  return (
    <div className="animate-drawer border-t border-white/[0.07] bg-[#0B0E15] px-4 py-5 sm:px-6">
      {build.quarantineNote && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#FCD34D]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <p>{build.quarantineNote}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Progress Chart + Real Visual Subsystems & Sub-Metrics */}
        <div className="space-y-4 lg:col-span-7">
          {/* Scene & Build Trajectory Graph */}
          <div className="rounded-xl border border-white/[0.06] bg-[#11141E] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-semibold text-[#F1F5FB]">
                  Community Telemetry Progression
                </h4>
                <p className="text-xs text-[#7F8BA4]">
                  Lab playability score (RT {rtOn ? 'On' : 'Off'}) &amp; measured 3D FPS trajectory
                </p>
              </div>
              <div className="flex items-center gap-4 font-telemetry text-[11px]">
                <span className="flex items-center gap-1.5 text-[#00F0FF]">
                  <span className="h-2 w-2 rounded-full bg-[#00F0FF]" />
                  Score (0–100)
                </span>
                <span className="flex items-center gap-1.5 text-[#FF2A85]">
                  <span className="h-2 w-2 rounded-full bg-[#FF2A85]" />
                  3D FPS
                </span>
              </div>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={build.history}
                  margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id={`grad-${build.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00F0FF" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#00F0FF" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#7D89A1', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="score"
                    domain={[0, 100]}
                    tick={{ fill: '#7D89A1', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="fps"
                    orientation="right"
                    domain={[0, 45]}
                    tick={{ fill: '#FF6AA8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0C12',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '12px',
                      color: '#E8EDF5',
                    }}
                  />
                  <Area
                    yAxisId="score"
                    type="monotone"
                    dataKey="score"
                    name="Score"
                    stroke="#00F0FF"
                    strokeWidth={2}
                    fill={`url(#grad-${build.id})`}
                  />
                  <Line
                    yAxisId="fps"
                    type="monotone"
                    dataKey="fps3d"
                    name="3D Avg FPS"
                    stroke="#FF2A85"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#FF2A85', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Real Measured Vendor & OS Splits (from PortWatch Lab community.json) */}
          {(vendorEntries.length > 0 || osEntries.length > 0) && (
            <div className="rounded-xl border border-white/[0.06] bg-[#11141E] p-4">
              <h4 className="font-display text-sm font-semibold text-[#F1F5FB]">
                Measured Community Lab Splits (Hardware &amp; OS)
              </h4>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {vendorEntries.map(([vendor, data]) => (
                  <div
                    key={vendor}
                    className="rounded-lg border border-white/[0.05] bg-[#0A0D14] p-2.5"
                  >
                    <span className="font-telemetry text-[10px] uppercase text-[#7D89A1]">
                      {vendor}
                    </span>
                    <p className="mt-1 font-telemetry text-sm font-bold text-[#00F0FF]">
                      {data.fps} FPS
                    </p>
                    <p className="font-telemetry text-[10px] text-[#6B778F]">
                      {data.reports} lab runs
                    </p>
                  </div>
                ))}
                {osEntries.map(([osName, data]) => (
                  <div
                    key={osName}
                    className="rounded-lg border border-white/[0.05] bg-[#0A0D14] p-2.5"
                  >
                    <span className="font-telemetry text-[10px] uppercase text-[#7D89A1]">
                      {osName}
                    </span>
                    <p className="mt-1 font-telemetry text-sm font-bold text-[#34D399]">
                      {data.fps} FPS
                    </p>
                    <p className="font-telemetry text-[10px] text-[#6B778F]">
                      {data.reports} lab runs
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5 Weighted Sub-Metrics + Real 11-Feature Visual Matrix */}
          <div className="rounded-xl border border-white/[0.06] bg-[#11141E] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-display text-sm font-semibold text-[#F1F5FB]">
                Playability &amp; Visual Subsystem Breakdown
              </h4>
              <span className="font-telemetry text-xs font-semibold text-[#00F0FF]">
                Lab Score: {score.toFixed(1)} / 100
              </span>
            </div>
            <div className="space-y-2.5">
              {metricKeys.map((key) => {
                const meta = SCORE_WEIGHTS[key]
                const val = build.subMetrics[key]
                const maxPts = Math.round(meta.weight * 100)
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#C4CFE2]">
                        {meta.label}{' '}
                        <span className="font-telemetry text-[11px] text-[#6B778F]">
                          ({maxPts}% wt)
                        </span>
                      </span>
                      <span className="font-telemetry text-xs text-[#E8EDF5]">{val}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${val}%`,
                          backgroundColor:
                            val >= 75 ? '#00F0FF' : val >= 50 ? '#38BDF8' : '#FF2A85',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            {featureEntries.length > 0 && (
              <div className="mt-4 border-t border-white/[0.06] pt-3.5">
                <p className="mb-2 font-telemetry text-[10px] uppercase tracking-wider text-[#7D89A1]">
                  Tester-Rated Rendering Subsystems (PortWatch Lab)
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {featureEntries.map(([feat, val]) => {
                    const pct = Math.round(val * 100)
                    return (
                      <div
                        key={feat}
                        className="flex items-center justify-between rounded bg-[#0A0D14] px-2.5 py-1.5 font-telemetry text-[11px]"
                      >
                        <span className="capitalize text-[#94A0B8]">{feat}</span>
                        <span
                          className={
                            pct >= 80
                              ? 'font-semibold text-[#34D399]'
                              : pct >= 60
                                ? 'text-[#00F0FF]'
                                : 'text-[#FF7AB4]'
                          }
                        >
                          {pct}%
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Repository Metadata, Known Notes / DMCA Info, & Actions */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="space-y-4">
            <div className="rounded-xl border border-white/[0.06] bg-[#11141E] p-4">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-[#F1F5FB]">
                  Repository &amp; Lab Specs
                </h4>
                {build.repoUrl && (
                  <a
                    href={build.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[#00F0FF]/30 bg-[#00F0FF]/10 px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/20"
                  >
                    <span>Source Repo</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-[#94A0B8]">
                {build.summary}
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5 font-telemetry text-xs">
                <div className="rounded-lg bg-[#0A0D14] p-2.5">
                  <span className="flex items-center gap-1.5 text-[10px] uppercase text-[#6B778F]">
                    <Cpu className="h-3 w-3 text-[#00F0FF]" />
                    Architecture
                  </span>
                  <p className="mt-1 font-sans text-xs font-medium text-[#E8EDF5]">
                    {build.architecture}
                  </p>
                </div>
                <div className="rounded-lg bg-[#0A0D14] p-2.5">
                  <span className="flex items-center gap-1.5 text-[10px] uppercase text-[#6B778F]">
                    <Users className="h-3 w-3 text-[#10B981]" />
                    Lab Samples
                  </span>
                  <p className="mt-1 text-xs font-medium text-[#E8EDF5]">
                    {build.testersCount.toLocaleString()} testers ·{' '}
                    {build.sampleCount.toLocaleString()} runs
                  </p>
                </div>
                <div className="rounded-lg bg-[#0A0D14] p-2.5">
                  <span className="flex items-center gap-1.5 text-[10px] uppercase text-[#6B778F]">
                    <Clock className="h-3 w-3 text-[#F59E0B]" />
                    Crash Rate
                  </span>
                  <p className="mt-1 text-xs font-medium text-[#E8EDF5]">
                    {build.crashesPerHour != null && build.crashesPerHour > 0
                      ? `${build.crashesPerHour.toFixed(2)}/hr (~${build.medianCrashFreeMins}m)`
                      : build.medianCrashFreeMins > 0
                        ? `~${build.medianCrashFreeMins}m stable`
                        : 'Not measured'}
                  </p>
                </div>
                <div className="rounded-lg bg-[#0A0D14] p-2.5">
                  <span className="flex items-center gap-1.5 text-[10px] uppercase text-[#6B778F]">
                    <HardDrive className="h-3 w-3 text-[#C4CFE2]" />
                    Works Share
                  </span>
                  <p className="mt-1 text-xs font-medium text-[#E8EDF5]">
                    {build.worksShare != null
                      ? `${Math.round(build.worksShare * 100)}% reported working`
                      : build.saveSupport}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1 font-telemetry text-[11px] text-[#7D89A1]">
                {build.repoSlug && (
                  <p>
                    <strong className="text-[#B3BFD4]">Repo:</strong> {build.repoSlug}
                    {build.githubStars != null && build.githubStars > 0
                      ? ` · ★ ${build.githubStars.toLocaleString()}`
                      : ''}
                  </p>
                )}
                <p>
                  <strong className="text-[#B3BFD4]">Linux / Proton:</strong>{' '}
                  {build.linuxSupportNote}
                </p>
              </div>
            </div>

            {/* DMCA Record OR Lab Notes / Blockers */}
            {build.dmca ? (
              <div className="rounded-xl border border-[#FF2A85]/30 bg-[#181018] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF6AA8]">
                    <ShieldOff className="h-4 w-4 text-[#FF2A85]" />
                    <span>Archived / Takedown Record</span>
                  </div>
                  {build.dmca.noticeUrl && (
                    <a
                      href={build.dmca.noticeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-telemetry text-[10px] text-[#FF8CB9] hover:underline"
                    >
                      <span>DMCA Filing</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#D8B4C6]">
                  {build.dmca.reason}
                </p>
                <div className="mt-3 flex flex-wrap gap-3 font-telemetry text-[11px] text-[#C49DB1]">
                  <span>Date: {build.dmca.takedownDate}</span>
                  {build.dmca.forksImpacted > 0 && (
                    <span>
                      Forks impacted: {build.dmca.forksImpacted.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[#A98899]">Active Successors:</span>
                  {build.dmca.successorIds.map((succId) => {
                    const succ = allBuilds.find((b) => b.id === succId)
                    if (!succ) return null
                    return (
                      <button
                        key={succId}
                        type="button"
                        onClick={() => onSelectSuccessor(succId)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#00F0FF]/30 bg-[#00F0FF]/10 px-2.5 py-1 font-telemetry text-[11px] font-medium text-[#00F0FF] transition-colors hover:bg-[#00F0FF]/20"
                      >
                        <span>{succ.name}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.06] bg-[#11141E] p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 font-display text-sm font-semibold text-[#F1F5FB]">
                    <Bug className="h-4 w-4 text-[#FF2A85]" />
                    <span>Lab Findings &amp; Known Caveats</span>
                  </h4>
                  <span className="font-telemetry text-[11px] text-[#7D89A1]">
                    {build.knownBugs.length} logged
                  </span>
                </div>
                <ul className="space-y-2">
                  {build.knownBugs.map((bug) => (
                    <li
                      key={bug.id}
                      className="flex items-start gap-2.5 rounded-lg bg-[#0A0D14] px-3 py-2 text-xs text-[#B3BFD4]"
                    >
                      <span
                        className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 font-telemetry text-[10px] font-semibold ${
                          BUG_CATEGORY_STYLES[bug.category] ?? ''
                        }`}
                      >
                        {bug.category}
                      </span>
                      <span className="leading-relaxed">{bug.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Drawer Action Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              id={`drawer-star-${build.id}`}
              type="button"
              onClick={() => onToggleStar(build)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                isStarred
                  ? 'border-[#00F0FF]/40 bg-[#00F0FF]/12 text-[#00F0FF]'
                  : 'border-white/[0.1] bg-[#151926] text-[#D5DFEF] hover:border-white/[0.2] hover:bg-[#1B2030]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#00F0FF]' : ''}`} />
              <span>{isStarred ? 'In Watchlist' : 'Watchlist'}</span>
            </button>

            <button
              id={`drawer-compare-${build.id}`}
              type="button"
              disabled={!isCompared && compareFull}
              onClick={() => onToggleCompare(build.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                isCompared
                  ? 'border-[#FF2A85]/40 bg-[#FF2A85]/12 text-[#FF6AA8]'
                  : 'border-white/[0.1] bg-[#151926] text-[#D5DFEF] hover:border-white/[0.2] hover:bg-[#1B2030]'
              }`}
            >
              {isCompared ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <GitCompareArrows className="h-3.5 w-3.5" />
              )}
              <span>{isCompared ? 'Comparing' : 'Compare'}</span>
            </button>

            {build.tier !== 'dmca' && (
              <button
                id={`drawer-log-report-${build.id}`}
                type="button"
                onClick={() => onLogReport(build.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#00F0FF]/30 bg-[#00F0FF]/10 px-3 py-2 text-xs font-semibold text-[#00F0FF] transition-colors hover:bg-[#00F0FF]/20 sm:w-auto"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Log Test Run</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
