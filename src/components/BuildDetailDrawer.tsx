import {
  AlertTriangle,
  ArrowUpRight,
  Bug,
  Check,
  ExternalLink,
  GitCompareArrows,
  PlusCircle,
  ShieldOff,
  Star,
  Tag,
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
import { getBuildPlayabilityScore } from '../data/builds'
import { formatRelativeTime } from '../services/portwatchAdapter'
import type { PortBuild, RtMode } from '../types/telemetry'

interface BuildDetailDrawerProps {
  build: PortBuild
  allBuilds: PortBuild[]
  rtMode: RtMode
  isStarred: boolean
  isCompared: boolean
  compareFull: boolean
  onToggleStar: (build: PortBuild) => void
  onToggleCompare: (buildId: string) => void
  onLogReport: (buildId: string) => void
  onSelectSuccessor: (buildId: string) => void
}

const BUG_CATEGORY_STYLES: Record<string, string> = {
  GFX: 'bg-[#00E5FF]/12 text-[#00E5FF] border-[#00E5FF]/25',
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
  rtMode,
  isStarred,
  isCompared,
  compareFull,
  onToggleStar,
  onToggleCompare,
  onLogReport,
  onSelectSuccessor,
}: BuildDetailDrawerProps) {
  const score = getBuildPlayabilityScore(build, rtMode)
  const featureEntries = build.visualFeatures
    ? Object.entries(build.visualFeatures).filter(([, v]) => typeof v === 'number')
    : []
  const vendorEntries = build.byVendor ? Object.entries(build.byVendor) : []
  const osEntries = build.byOs ? Object.entries(build.byOs) : []

  return (
    <div className="animate-drawer mt-4 space-y-5 border-t border-white/[0.07] pt-5">
      {build.quarantineNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FCD34D]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <p>{build.quarantineNote}</p>
        </div>
      )}

      {/* Real Latest GitHub Release Notes Panel (GitHub Releases style) */}
      {build.latestRelease && (
        <div className="rounded-xl border border-white/[0.08] bg-[#0B0E16] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h4 className="font-display text-base font-bold text-[#F5F8FD]">
                {build.latestRelease.name}
              </h4>
              <span className="rounded-full border border-[#10E3B4]/40 bg-[#10E3B4]/10 px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#34D399]">
                Latest
              </span>
              <span className="inline-flex items-center gap-1 font-telemetry text-[11px] text-[#7D89A1]">
                <Tag className="h-3 w-3" />
                {build.latestRelease.tag}
              </span>
              {build.latestRelease.publishedAt && (
                <span className="text-xs text-[#7D89A1]">
                  · released {formatRelativeTime(build.latestRelease.publishedAt)}
                </span>
              )}
            </div>
            {build.latestRelease.htmlUrl && (
              <a
                href={build.latestRelease.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-[#C4CFE2] hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
              >
                <span>Release on GitHub</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {build.latestRelease.highlights.length > 0 ? (
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#CBD5E7]">
              {build.latestRelease.highlights.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00E5FF]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-[#8B97AF]">{build.summary}</p>
          )}
        </div>
      )}

      {/* Clean 2-Column Telemetry Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Lab Splits + Progression Chart */}
        <div className="space-y-4 lg:col-span-7">
          {/* Real Measured Vendor & OS Splits */}
          {(vendorEntries.length > 0 || osEntries.length > 0) && (
            <div className="rounded-xl border border-white/[0.06] bg-[#0B0E16] p-4">
              <p className="font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#7D89A1]">
                Measured Hardware &amp; OS Lab Splits
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {vendorEntries.map(([vendor, data]) => (
                  <div
                    key={vendor}
                    className="rounded-lg bg-[#111521] px-3 py-2.5"
                  >
                    <span className="font-telemetry text-[10px] uppercase text-[#7D89A1]">
                      {vendor}
                    </span>
                    <p className="mt-0.5 font-telemetry text-sm font-bold text-[#00E5FF]">
                      {data.fps} FPS
                    </p>
                    <p className="font-telemetry text-[10px] text-[#6B778F]">
                      {data.reports} runs
                    </p>
                  </div>
                ))}
                {osEntries.map(([osName, data]) => (
                  <div
                    key={osName}
                    className="rounded-lg bg-[#111521] px-3 py-2.5"
                  >
                    <span className="font-telemetry text-[10px] uppercase text-[#7D89A1]">
                      {osName}
                    </span>
                    <p className="mt-0.5 font-telemetry text-sm font-bold text-[#10E3B4]">
                      {data.fps} FPS
                    </p>
                    <p className="font-telemetry text-[10px] text-[#6B778F]">
                      {data.reports} runs
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Progression Chart */}
          <div className="rounded-xl border border-white/[0.06] bg-[#0B0E16] p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#7D89A1]">
                Score &amp; 3D FPS Progression
              </span>
              <span className="font-telemetry text-xs font-semibold text-[#00E5FF]">
                {score.toFixed(1)}%
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={build.history}
                  margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id={`grad-${build.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00E5FF" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#00E5FF" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#6B778F', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="score"
                    domain={[0, 100]}
                    tick={{ fill: '#6B778F', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="fps"
                    orientation="right"
                    domain={[0, 45]}
                    tick={{ fill: '#FF6AA8', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090B10',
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
                    name="Score %"
                    stroke="#00E5FF"
                    strokeWidth={2}
                    fill={`url(#grad-${build.id})`}
                  />
                  <Line
                    yAxisId="fps"
                    type="monotone"
                    dataKey="fps3d"
                    name="3D FPS"
                    stroke="#FF2A85"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Visual Fidelity Matrix + Caveats / DMCA Record */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="space-y-4">
            {featureEntries.length > 0 && (
              <div className="rounded-xl border border-white/[0.06] bg-[#0B0E16] p-4">
                <p className="font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#7D89A1]">
                  Tester-Rated Visual Fidelity
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {featureEntries.map(([feat, val]) => {
                    const pct = Math.round(val * 100)
                    return (
                      <div
                        key={feat}
                        className="flex items-center justify-between rounded-lg bg-[#111521] px-2.5 py-1.5 font-telemetry text-[11px]"
                      >
                        <span className={feat === 'hud' ? 'uppercase text-[#9AA6BE]' : 'capitalize text-[#9AA6BE]'}>
                          {feat === 'hud' ? 'HUD' : feat}
                        </span>
                        <span
                          className={
                            pct >= 80
                              ? 'font-semibold text-[#10E3B4]'
                              : pct >= 60
                                ? 'text-[#00E5FF]'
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

            {build.dmca ? (
              <div className="rounded-xl border border-[#FF2A85]/25 bg-[#160F17] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF7AB4]">
                    <ShieldOff className="h-3.5 w-3.5" />
                    {build.dmca.authority}
                  </span>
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
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {build.dmca.successorIds.map((succId) => {
                    const succ = allBuilds.find((b) => b.id === succId)
                    if (!succ) return null
                    return (
                      <button
                        key={succId}
                        type="button"
                        onClick={() => onSelectSuccessor(succId)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-0.5 font-telemetry text-[10px] text-[#00E5FF] hover:bg-[#00E5FF]/20"
                      >
                        <span>{succ.name}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.06] bg-[#0B0E16] p-4">
                <p className="flex items-center gap-1.5 font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#7D89A1]">
                  <Bug className="h-3.5 w-3.5 text-[#FF2A85]" />
                  Lab Notes &amp; Caveats
                </p>
                <ul className="mt-2.5 space-y-2">
                  {build.knownBugs.slice(0, 3).map((bug) => (
                    <li
                      key={bug.id}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#A8B4CA]"
                    >
                      <span
                        className={`mt-0.5 shrink-0 rounded border px-1.5 py-0.5 font-telemetry text-[9px] font-semibold ${
                          BUG_CATEGORY_STYLES[bug.category] ?? ''
                        }`}
                      >
                        {bug.category}
                      </span>
                      <span>{bug.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Clean Action Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              id={`drawer-star-${build.id}`}
              type="button"
              onClick={() => onToggleStar(build)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                isStarred
                  ? 'border-[#00E5FF]/40 bg-[#00E5FF]/12 text-[#00E5FF]'
                  : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5E7] hover:bg-white/[0.07]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#00E5FF]' : ''}`} />
              <span>{isStarred ? 'Watchlisted' : 'Watchlist'}</span>
            </button>

            <button
              id={`drawer-compare-${build.id}`}
              type="button"
              disabled={!isCompared && compareFull}
              onClick={() => onToggleCompare(build.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-40 ${
                isCompared
                  ? 'border-[#FF2A85]/45 bg-[#FF2A85]/12 text-[#FF7AB4]'
                  : 'border-white/[0.1] bg-white/[0.03] text-[#CBD5E7] hover:bg-white/[0.07]'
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
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3.5 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/20"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Log run</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
