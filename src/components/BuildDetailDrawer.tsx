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
  GFX: 'bg-[#FFC596]/14 text-[#FFC596] border-[#FFC596]/30',
  MEM: 'bg-[#FFDF80]/14 text-[#FFDF80] border-[#FFDF80]/30',
  CRASH: 'bg-[#FFB2C6]/16 text-[#FFB2C6] border-[#FFB2C6]/35',
  AUDIO: 'bg-white/[0.08] text-[#E4E2F0] border-white/[0.16]',
  SAVE: 'bg-[#FFDF80]/14 text-[#FFDF80] border-[#FFDF80]/30',
  SEC: 'bg-[#F4717C]/20 text-[#FFB2C6] border-[#F4717C]/40',
  INFO: 'bg-white/[0.06] text-[#B8B6CE] border-white/[0.12]',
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
    <div className="animate-drawer mt-4 space-y-5 border-t border-white/[0.09] pt-5">
      {build.quarantineNote && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#FFDF80]/30 bg-[#FFDF80]/10 px-4 py-3 text-xs text-[#FFF9CB]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFDF80]" />
          <p>{build.quarantineNote}</p>
        </div>
      )}

      {/* Real Latest GitHub Release Notes Panel */}
      {build.latestRelease && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#0c0d1b]/90 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h4 className="font-artdeco text-2xl font-bold text-[#FFF9CB]">
                {build.latestRelease.name}
              </h4>
              <span className="rounded-full bg-[#EEFF99] px-2.5 py-0.5 font-telemetry text-[10px] font-bold text-[#111117]">
                Latest
              </span>
              <span className="inline-flex items-center gap-1 font-telemetry text-[11px] text-[#B1A1E8]">
                <Tag className="h-3 w-3" />
                {build.latestRelease.tag}
              </span>
              {build.latestRelease.publishedAt && (
                <span className="text-xs text-[#A6A5BD]">
                  · released {formatRelativeTime(build.latestRelease.publishedAt)}
                </span>
              )}
            </div>
            {build.latestRelease.htmlUrl && (
              <a
                href={build.latestRelease.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rs-pill-outline inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold"
              >
                <span>Release on GitHub</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {build.latestRelease.highlights.length > 0 ? (
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#E4E2F0]">
              {build.latestRelease.highlights.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB2C6]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-[#A6A5BD]">{build.summary}</p>
          )}
        </div>
      )}

      {/* 2-Column Telemetry Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Lab Splits + Sunset Progression Chart */}
        <div className="space-y-4 lg:col-span-7">
          {(vendorEntries.length > 0 || osEntries.length > 0) && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0c0d1b]/90 p-4">
              <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.16em] text-[#B1A1E8]">
                Measured Hardware &amp; OS Lab Splits
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {vendorEntries.map(([vendor, data]) => (
                  <div
                    key={vendor}
                    className="rounded-xl bg-[#18182d] px-3 py-2.5"
                  >
                    <span className="font-telemetry text-[10px] uppercase text-[#A6A5BD]">
                      {vendor}
                    </span>
                    <p className="mt-0.5 font-telemetry text-sm font-bold text-[#FFC596]">
                      {data.fps} FPS
                    </p>
                    <p className="font-telemetry text-[10px] text-[#8A89A6]">
                      {data.reports} runs
                    </p>
                  </div>
                ))}
                {osEntries.map(([osName, data]) => (
                  <div
                    key={osName}
                    className="rounded-xl bg-[#18182d] px-3 py-2.5"
                  >
                    <span className="font-telemetry text-[10px] uppercase text-[#A6A5BD]">
                      {osName}
                    </span>
                    <p className="mt-0.5 font-telemetry text-sm font-bold text-[#99FFAA]">
                      {data.fps} FPS
                    </p>
                    <p className="font-telemetry text-[10px] text-[#8A89A6]">
                      {data.reports} runs
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/[0.08] bg-[#0c0d1b]/90 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-telemetry text-[10px] font-bold uppercase tracking-[0.16em] text-[#B1A1E8]">
                Score &amp; 3D FPS Progression
              </span>
              <span className="font-telemetry text-xs font-bold text-[#FFF9CB]">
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
                      <stop offset="0%" stopColor="#FFB2C6" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#FFB2C6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#8A89A6', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="score"
                    domain={[0, 100]}
                    tick={{ fill: '#8A89A6', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="fps"
                    orientation="right"
                    domain={[0, 45]}
                    tick={{ fill: '#FFC596', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111117',
                      border: '1px solid rgba(255,178,198,0.25)',
                      borderRadius: '12px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '12px',
                      color: '#FFF9CB',
                    }}
                  />
                  <Area
                    yAxisId="score"
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#FFB2C6"
                    strokeWidth={2.2}
                    fill={`url(#grad-${build.id})`}
                  />
                  <Line
                    yAxisId="fps"
                    type="monotone"
                    dataKey="fps3d"
                    name="3D FPS"
                    stroke="#FFDF80"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Visual Fidelity Matrix + Caveats / DMCA + Actions */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="space-y-4">
            {featureEntries.length > 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0c0d1b]/90 p-4">
                <p className="font-telemetry text-[10px] font-bold uppercase tracking-[0.16em] text-[#B1A1E8]">
                  Tester-Rated Visual Fidelity
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {featureEntries.map(([feat, val]) => {
                    const pct = Math.round(val * 100)
                    return (
                      <div
                        key={feat}
                        className="flex items-center justify-between rounded-xl bg-[#18182d] px-2.5 py-1.5 font-telemetry text-[11px]"
                      >
                        <span
                          className={
                            feat === 'hud'
                              ? 'uppercase text-[#C5C3DC]'
                              : 'capitalize text-[#C5C3DC]'
                          }
                        >
                          {feat === 'hud' ? 'HUD' : feat}
                        </span>
                        <span
                          className={
                            pct >= 80
                              ? 'font-bold text-[#99FFAA]'
                              : pct >= 60
                                ? 'text-[#FFC596]'
                                : 'text-[#FFB2C6]'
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
              <div className="rs-card-rose rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFB2C6]">
                    <ShieldOff className="h-3.5 w-3.5" />
                    {build.dmca.authority}
                  </span>
                  {build.dmca.noticeUrl && (
                    <a
                      href={build.dmca.noticeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-telemetry text-[10px] text-[#FFF9CB] hover:underline"
                    >
                      <span>DMCA Filing</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#E4C8D8]">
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
                        className="inline-flex items-center gap-1 rounded-full bg-[#FFB2C6]/18 px-2.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#FFF9CB] hover:bg-[#FFB2C6] hover:text-[#111117]"
                      >
                        <span>{succ.name}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0c0d1b]/90 p-4">
                <p className="flex items-center gap-1.5 font-telemetry text-[10px] font-bold uppercase tracking-[0.16em] text-[#B1A1E8]">
                  <Bug className="h-3.5 w-3.5 text-[#FFB2C6]" />
                  Lab Notes &amp; Caveats
                </p>
                <ul className="mt-2.5 space-y-2">
                  {build.knownBugs.slice(0, 3).map((bug) => (
                    <li
                      key={bug.id}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#C5C3DC]"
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

          {/* Rockstar Pill Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              id={`drawer-star-${build.id}`}
              type="button"
              onClick={() => onToggleStar(build)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                isStarred
                  ? 'border-[#FFDF80]/50 bg-[#FFDF80]/15 text-[#FFDF80]'
                  : 'border-white/[0.16] bg-white/[0.04] text-[#E4E2F0] hover:border-[#FFF9CB]/40 hover:text-[#FFF9CB]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-[#FFDF80]' : ''}`} />
              <span>{isStarred ? 'Watchlisted' : 'Watchlist'}</span>
            </button>

            <button
              id={`drawer-compare-${build.id}`}
              type="button"
              disabled={!isCompared && compareFull}
              onClick={() => onToggleCompare(build.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-40 ${
                isCompared
                  ? 'border-[#FFB2C6]/55 bg-[#FFB2C6]/18 text-[#FFB2C6]'
                  : 'border-white/[0.16] bg-white/[0.04] text-[#E4E2F0] hover:border-[#FFF9CB]/40 hover:text-[#FFF9CB]'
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
                className="rs-pill-pink inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Log Run</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
