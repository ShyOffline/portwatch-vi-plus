import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Gauge,
  Layers,
  Monitor,
} from 'lucide-react'
import leonidaSunsetUrl from '../assets/leonida-sunset.jpg'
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
  const size = 172
  const stroke = 11
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const sweepFraction = 240 / 360
  const trackLength = circumference * sweepFraction
  const clamped = Math.min(100, Math.max(0, score))
  const filledLength = trackLength * (clamped / 100)

  return (
    <div className="relative flex h-[172px] w-[172px] shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        aria-label={`Playability readiness ${clamped.toFixed(1)} percent`}
      >
        <defs>
          <linearGradient id="rsSunsetArc" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFDF80" />
            <stop offset="50%" stopColor="#F4717C" />
            <stop offset="100%" stopColor="#E963C7" />
          </linearGradient>
          <filter id="rsSunsetGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${trackLength} ${circumference}`}
          transform={`rotate(150 ${size / 2} ${size / 2})`}
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - 14}
          fill="none"
          stroke="rgba(255,249,203,0.12)"
          strokeWidth="1"
          strokeDasharray="2 7"
          transform={`rotate(150 ${size / 2} ${size / 2})`}
        />

        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#rsSunsetArc)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filledLength} ${circumference}`}
          transform={`rotate(150 ${size / 2} ${size / 2})`}
          filter="url(#rsSunsetGlow)"
          style={{ transition: 'stroke-dasharray 500ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
        <span className="font-telemetry text-[9px] font-semibold uppercase tracking-[0.2em] text-[#B1A1E8]">
          READINESS
        </span>
        <div className="mt-0.5 flex items-baseline">
          <span className="font-artdeco text-[44px] font-extrabold text-[#FFF9CB]">
            {clamped.toFixed(1)}
          </span>
          <span className="ml-0.5 font-artdeco text-xl font-bold text-[#FFB2C6]">
            %
          </span>
        </div>
        <span className="mt-1 rounded-full bg-[#EEFF99]/15 px-2.5 py-0.5 font-telemetry text-[9px] font-bold uppercase tracking-wider text-[#EEFF99]">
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
      className="relative overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#0c0d1b] shadow-[0_32px_80px_-28px_rgba(0,0,0,0.95)]"
    >
      {/* Original Golden-Hour Leonida Bay Sunset Backdrop */}
      <img
        src={leonidaSunsetUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(108deg, rgba(17,17,23,0.78) 0%, rgba(22,17,34,0.40) 50%, rgba(17,14,28,0.84) 100%), linear-gradient(180deg, rgba(17,17,23,0.14) 0%, rgba(17,17,23,0.92) 100%)',
        }}
      />

      {/* Content */}
      <div className="relative z-10 p-6 sm:p-8 lg:p-9">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.18fr_0.82fr]">
          {/* LEFT: Radial Sunset Readiness Gauge + Art Deco Editorial Verdict */}
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <RadialReadinessGauge
              score={leaderScore}
              rtLabel={leaderEff?.activeRtOn ? 'RT ON' : 'RT OFF'}
            />

            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2 font-telemetry text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B1A1E8]">
                <span>WELCOME TO LEONIDA</span>
                <span className="text-white/25">·</span>
                <span className="text-[#FFC596]">{daysSinceConsole}D LAUNCH</span>
                <span className="text-white/25">·</span>
                <span className="text-[#FFB2C6]">{daysSinceDrop}D EXE</span>
              </div>

              <h1 className="font-artdeco text-4xl font-extrabold text-[#FFF9CB] sm:text-5xl">
                Does GTA VI run on PC yet?
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-[#E4E2F0]">
                Community compatibility layers boot cleanly to{' '}
                <strong className="font-semibold text-[#FFF9CB]">60 FPS</strong> menus
                and reach{' '}
                <strong className="font-telemetry font-bold text-[#FFC596]">
                  {leaderEff ? `${leaderEff.avgFps} FPS` : '31.7 FPS'}
                </strong>{' '}
                in 3D open-world gameplay at 1440p — verified by{' '}
                <strong className="font-telemetry text-white">
                  {meta.totalTesters.toLocaleString()}
                </strong>{' '}
                testers.
              </p>

              {/* Rockstar Signature Pastel Pill CTAs */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  id="hero-open-estimator-btn"
                  type="button"
                  onClick={onOpenEstimator}
                  className="rs-pill-pink inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold active:scale-[0.98]"
                >
                  <Gauge className="h-3.5 w-3.5" />
                  <span>Estimate My FPS</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  id="hero-log-run-btn"
                  type="button"
                  onClick={onOpenSubmitModal}
                  className="rs-pill-lime inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold active:scale-[0.98]"
                >
                  <span>Submit Lab Run</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Rockstar Dusk-Plum Live Top 3 Podium Card */}
          <div className="rs-card-plum rounded-[22px] p-4 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-telemetry text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFC596]">
                <Flame className="h-3.5 w-3.5 text-[#F4717C]" />
                LIVE TOP 3 PODIUM
              </span>
              <span className="font-telemetry text-[10px] text-[#A6A5BD]">
                {verifiedBuilds.length} ranked · 2h sync
              </span>
            </div>

            <div className="space-y-2">
              {podium.map((b, idx) => {
                const sc = getBuildPlayabilityScore(b, rtMode)
                const eff = getEffectiveTelemetry(b, rtMode, false)
                const rankAccent =
                  idx === 0
                    ? 'text-[#FFDF80]'
                    : idx === 1
                      ? 'text-[#FFB2C6]'
                      : 'text-[#89F5E3]'
                return (
                  <button
                    key={b.id}
                    id={idx === 0 ? 'hero-inspect-leader-btn' : `hero-podium-${b.id}`}
                    type="button"
                    onClick={() => onInspectBuild(b.id)}
                    className="group flex w-full items-center justify-between gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.04] px-3 py-2 text-left transition-all hover:border-[#FFB2C6]/45 hover:bg-white/[0.08]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className={`font-artdeco text-lg font-bold ${rankAccent}`}>
                        #{idx + 1}
                      </span>
                      {b.avatarUrl ? (
                        <img
                          src={b.avatarUrl}
                          alt={b.name}
                          className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-white/25"
                        />
                      ) : (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2f2e52] font-display text-[11px] font-bold text-[#FFF9CB]">
                          {b.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-[#FFFFFF] group-hover:text-[#FFF9CB]">
                            {b.name}
                          </span>
                          {b.latestRelease?.tag && (
                            <span className="shrink-0 rounded-full bg-[#EEFF99]/16 px-1.5 py-0.5 font-telemetry text-[9px] font-semibold text-[#EEFF99]">
                              {b.latestRelease.tag}
                            </span>
                          )}
                        </div>
                        <p className="truncate font-telemetry text-[10px] text-[#A6A5BD]">
                          {eff.avgFps} FPS · {eff.vramGb > 0 ? `${eff.vramGb} GB` : 'Lab'} ·{' '}
                          {b.testersCount.toLocaleString()} users
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-artdeco text-xl font-bold text-[#FFF9CB]">
                        {sc.toFixed(1)}%
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[#8A89A6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FFB2C6]" />
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Compact Totals Strip */}
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3 text-center font-telemetry">
              <div>
                <p className="text-xs font-bold text-[#FFF9CB]">
                  {meta.totalReports.toLocaleString()}
                </p>
                <p className="text-[10px] text-[#A6A5BD]">Lab runs</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#99FFAA]">60 FPS</p>
                <p className="text-[10px] text-[#A6A5BD]">2D Menus</p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#FFB2C6]">
                  {meta.dmcaNoticeCount}
                </p>
                <p className="text-[10px] text-[#A6A5BD]">DMCA filings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Sunset Milestone Runway */}
        <div className="mt-7 border-t border-white/[0.1] pt-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-4 text-[#D9D6EC]">
              <span className="inline-flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 text-[#99FFAA]" />
                <span>2D Menus: Verified</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#FFC596]" />
                <span>
                  3D Open-World:{' '}
                  {leaderEff ? `${leaderEff.avgFps} FPS native` : 'Playable'}
                </span>
              </span>
            </div>
            <span className="font-telemetry text-[10px] text-[#A6A5BD]">
              Baseline: {meta.referenceSpec}
            </span>
          </div>

          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/[0.1]">
            <div
              className="rs-sunset-bar h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, leaderScore))}%` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-telemetry text-[10px]">
            {milestones.map((m) => {
              const reached = leaderScore >= m.pct
              return (
                <span
                  key={m.label}
                  className={reached ? 'text-[#FFF9CB]' : 'text-[#767594]'}
                >
                  <span className={reached ? 'text-[#FFB2C6]' : 'text-[#5C5B78]'}>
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
