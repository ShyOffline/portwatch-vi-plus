import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Gauge,
  Layers,
  Monitor,
} from 'lucide-react'
import {
  CONSOLE_LAUNCH_DATE,
  getBuildPlayabilityScore,
  getEffectiveTelemetry,
} from '../data/builds'
import type { LiveTelemetryMeta, PortBuild, RtMode } from '../types/telemetry'

interface HeroTelemetryProps {
  builds: PortBuild[]
  meta: LiveTelemetryMeta
  rtMode: RtMode
  onInspectBuild: (buildId: string) => void
  onOpenEstimator: () => void
  onOpenSubmitModal: () => void
}

function getDaysElapsed(isoStart: string, nowMs: number): number {
  const diff = nowMs - new Date(isoStart).getTime()
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

function RadialReadinessGauge({
  score,
  rtLabel,
}: {
  score: number
  rtLabel: string
}) {
  const size = 178
  const stroke = 11
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  // 240-degree speedometer sweep
  const sweepFraction = 240 / 360
  const trackLength = circumference * sweepFraction
  const clamped = Math.min(100, Math.max(0, score))
  const filledLength = trackLength * (clamped / 100)

  return (
    <div className="relative flex h-[178px] w-[178px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        aria-label={`Playability readiness ${clamped.toFixed(1)} percent`}
      >
        <defs>
          <linearGradient id="viceGaugeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF9E44" />
            <stop offset="50%" stopColor="#FF3D7F" />
            <stop offset="100%" stopColor="#00F0FF" />
          </linearGradient>
          <filter id="viceGaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background 240-degree arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${trackLength} ${circumference}`}
          transform={`rotate(150 ${size / 2} ${size / 2})`}
        />

        {/* Subtle inner scale ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - 14}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
          strokeDasharray="2 7"
          transform={`rotate(150 ${size / 2} ${size / 2})`}
        />

        {/* Active glowing Vice Dusk arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#viceGaugeGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filledLength} ${circumference}`}
          transform={`rotate(150 ${size / 2} ${size / 2})`}
          filter="url(#viceGaugeGlow)"
          style={{ transition: 'stroke-dasharray 500ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>

      {/* Center Readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
        <span className="font-telemetry text-[10px] font-semibold uppercase tracking-[0.16em] text-[#929EB6]">
          READINESS
        </span>
        <div className="mt-0.5 flex items-baseline">
          <span className="font-display text-4xl font-bold tracking-tight text-[#FFFFFF]">
            {clamped.toFixed(1)}
          </span>
          <span className="ml-0.5 font-display text-lg font-semibold text-[#00F0FF]">
            %
          </span>
        </div>
        <span className="mt-1 rounded-full bg-[#10E3B4]/14 px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#34D399]">
          PLAYABLE · {rtLabel}
        </span>
      </div>
    </div>
  )
}

export function HeroTelemetry({
  builds,
  meta,
  rtMode,
  onInspectBuild,
  onOpenEstimator,
  onOpenSubmitModal,
}: HeroTelemetryProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const verifiedBuilds = builds
    .filter((b) => b.tier === 'verified')
    .sort(
      (a, b) => getBuildPlayabilityScore(b, rtMode) - getBuildPlayabilityScore(a, rtMode),
    )

  const leader = verifiedBuilds[0]
  const podium = verifiedBuilds.slice(0, 3)
  const leaderScore = leader ? getBuildPlayabilityScore(leader, rtMode) : 0
  const leaderEff = leader ? getEffectiveTelemetry(leader, rtMode, false) : null

  const daysSinceConsole = getDaysElapsed(CONSOLE_LAUNCH_DATE, nowMs)
  const daysSinceDrop = getDaysElapsed(meta.exeReleasedAt, nowMs)

  const milestones = [
    { label: 'Exe runs', pct: 10 },
    { label: 'First frame', pct: 20 },
    { label: 'Main menu', pct: 30 },
    { label: '3D world', pct: 40 },
    { label: 'Playable', pct: 50 },
    { label: 'Complete', pct: 100 },
  ]

  return (
    <section
      aria-label="PortWatch VI+ telemetry hero"
      className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0B0D15] shadow-[0_28px_70px_-30px_rgba(0,0,0,0.95)]"
    >
      {/* Bespoke Vice City Midnight Horizon Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
        style={{ backgroundImage: 'url(./vice-horizon.jpg)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(115deg, rgba(8,9,14,0.92) 0%, rgba(10,12,20,0.74) 48%, rgba(8,9,14,0.9) 100%), linear-gradient(180deg, rgba(8,9,14,0.28) 0%, rgba(8,9,14,0.96) 100%)',
        }}
      />

      {/* Main Content */}
      <div className="relative z-10 p-6 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.18fr_0.82fr]">
          {/* LEFT: Radial Telemetry Gauge + Clear Verdict + CTAs */}
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <RadialReadinessGauge
              score={leaderScore}
              rtLabel={leaderEff?.activeRtOn ? 'RT ON' : 'RT OFF'}
            />

            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 font-telemetry text-[10px] uppercase tracking-[0.12em] text-[#929EB6]">
                <span className="text-[#FF9E44]">LEONIDA LAB</span>
                <span className="text-white/20">·</span>
                <span>{daysSinceConsole}D LAUNCH</span>
                <span className="text-white/20">·</span>
                <span>{daysSinceDrop}D EXE</span>
              </div>

              <h1 className="font-display text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-4xl">
                Does GTA VI run on PC yet?
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-[#B2BDD4]">
                Community compatibility layers boot to 60 FPS menus and reach{' '}
                <strong className="font-telemetry font-semibold text-[#00F0FF]">
                  {leaderEff ? `${leaderEff.avgFps} FPS` : '31.7 FPS'}
                </strong>{' '}
                in 3D open-world gameplay at 1440p — tracked live across{' '}
                <strong className="font-telemetry text-[#F0F4FA]">
                  {meta.totalTesters.toLocaleString()}
                </strong>{' '}
                testers.
              </p>

              {/* Two Clean Primary CTAs */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  id="hero-open-estimator-btn"
                  type="button"
                  onClick={onOpenEstimator}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#00F0FF] px-4 py-2 text-xs font-semibold text-[#08090E] transition-all hover:bg-[#52F4FF] active:scale-[0.98]"
                >
                  <Gauge className="h-3.5 w-3.5" />
                  <span>Estimate my PC FPS</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  id="hero-log-run-btn"
                  type="button"
                  onClick={onOpenSubmitModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-4 py-2 text-xs font-semibold text-[#E8EDF5] transition-colors hover:border-white/[0.25] hover:bg-white/[0.1]"
                >
                  <span>Submit lab run</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Glassmorphic Live Podium Deck */}
          <div className="telemetry-glass rounded-2xl p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-telemetry text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FF9E44]">
                <Flame className="h-3.5 w-3.5 text-[#FF3D7F]" />
                LIVE TOP 3 PODIUM
              </span>
              <span className="font-telemetry text-[10px] text-[#7D89A1]">
                {verifiedBuilds.length} ranked · 2h auto-sync
              </span>
            </div>

            <div className="space-y-1.5">
              {podium.map((b, idx) => {
                const sc = getBuildPlayabilityScore(b, rtMode)
                const eff = getEffectiveTelemetry(b, rtMode, false)
                const rankAccent =
                  idx === 0
                    ? 'text-[#FF9E44]'
                    : idx === 1
                      ? 'text-[#00F0FF]'
                      : 'text-[#CBD5E7]'
                return (
                  <button
                    key={b.id}
                    id={idx === 0 ? 'hero-inspect-leader-btn' : `hero-podium-${b.id}`}
                    type="button"
                    onClick={() => onInspectBuild(b.id)}
                    className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-left transition-all hover:border-white/[0.16] hover:bg-white/[0.07]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className={`font-telemetry text-xs font-bold ${rankAccent}`}>
                        #{idx + 1}
                      </span>
                      {b.avatarUrl ? (
                        <img
                          src={b.avatarUrl}
                          alt={b.name}
                          className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                        />
                      ) : (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#192033] font-display text-[10px] font-bold text-[#00F0FF]">
                          {b.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-xs font-bold text-[#F5F8FD] group-hover:text-[#00F0FF]">
                            {b.name}
                          </span>
                          {b.latestRelease?.tag && (
                            <span className="shrink-0 rounded bg-[#10E3B4]/12 px-1.5 py-0.5 font-telemetry text-[9px] font-medium text-[#6EE7B7]">
                              {b.latestRelease.tag}
                            </span>
                          )}
                        </div>
                        <p className="truncate font-telemetry text-[10px] text-[#7D89A1]">
                          {eff.avgFps} FPS · {eff.vramGb > 0 ? `${eff.vramGb} GB` : 'Lab'} ·{' '}
                          {b.testersCount.toLocaleString()} users
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-telemetry text-sm font-bold text-[#FFFFFF]">
                        {sc.toFixed(1)}%
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#6B778F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#00F0FF]" />
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Compact 2D vs 3D & Totals Footer */}
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3 text-center font-telemetry">
              <div>
                <p className="text-xs font-bold text-[#F5F8FD]">
                  {meta.totalReports.toLocaleString()}
                </p>
                <p className="text-[10px] text-[#7D89A1]">Lab runs</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#10E3B4]">60 FPS</p>
                <p className="text-[10px] text-[#7D89A1]">2D Menus</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#FF6AA8]">
                  {meta.dmcaNoticeCount}
                </p>
                <p className="text-[10px] text-[#7D89A1]">DMCA filings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Sleek Milestone Runway */}
        <div className="mt-7 border-t border-white/[0.08] pt-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-4 text-[#A8B4CA]">
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-[#10E3B4]" />
                <span>2D Menus: Verified</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#00F0FF]" />
                <span>3D Open-World: {leaderEff ? `${leaderEff.avgFps} FPS native` : 'Playable'}</span>
              </span>
            </div>
            <span className="font-telemetry text-[10px] text-[#7D89A1]">
              Baseline: {meta.referenceSpec}
            </span>
          </div>

          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="vice-bar-fill h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, leaderScore))}%` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-telemetry text-[10px]">
            {milestones.map((m) => {
              const reached = leaderScore >= m.pct
              return (
                <span
                  key={m.label}
                  className={reached ? 'text-[#D5DFEF]' : 'text-[#5C677E]'}
                >
                  <span className={reached ? 'text-[#00F0FF]' : 'text-[#4B556B]'}>
                    {m.pct}%
                  </span>{' '}
                  {m.label}
                </span>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
