import { useEffect, useState } from 'react'
import { ArrowRight, Check, Crown, Monitor, SlidersHorizontal } from 'lucide-react'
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
  onOpenSubmitModal: () => void
}

function getDaysElapsed(isoStart: string, nowMs: number): number {
  const diff = nowMs - new Date(isoStart).getTime()
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

function BuildAvatar({
  build,
  size = 'sm',
}: {
  build: PortBuild
  size?: 'xs' | 'sm'
}) {
  const dim = size === 'xs' ? 'h-5 w-5 text-[9px]' : 'h-7 w-7 text-[11px]'
  if (build.avatarUrl) {
    return (
      <img
        src={build.avatarUrl}
        alt={build.name}
        className={`${dim} rounded-full object-cover ring-1 ring-white/20`}
      />
    )
  }
  return (
    <span
      className={`${dim} inline-flex items-center justify-center rounded-full bg-[#1C2336] font-display font-bold text-[#00E5FF] ring-1 ring-white/15`}
    >
      {build.name.slice(0, 2).toUpperCase()}
    </span>
  )
}

export function HeroTelemetry({
  builds,
  meta,
  rtMode,
  onInspectBuild,
  onOpenSubmitModal,
}: HeroTelemetryProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [hoveredId, setHoveredId] = useState<string | null>(null)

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
  const leaderScore = leader ? getBuildPlayabilityScore(leader, rtMode) : 0
  const leaderEff = leader ? getEffectiveTelemetry(leader, rtMode, false) : null
  const topMarkers = verifiedBuilds.slice(0, 6).reverse()

  const daysSinceConsole = getDaysElapsed(CONSOLE_LAUNCH_DATE, nowMs)
  const daysSinceDrop = getDaysElapsed(meta.exeReleasedAt, nowMs)
  const activeCount = builds.filter((b) => b.tier !== 'dmca').length

  const focusedBuild =
    (hoveredId ? verifiedBuilds.find((b) => b.id === hoveredId) : null) ?? leader
  const focusedScore = focusedBuild
    ? getBuildPlayabilityScore(focusedBuild, rtMode)
    : leaderScore

  const milestones = [
    { pct: 6, label: 'Exe runs', stagger: false },
    { pct: 12, label: 'First frame', stagger: true },
    { pct: 18, label: 'Main menu', stagger: false },
    { pct: 24, label: 'In the world', stagger: true },
    { pct: 30, label: 'Playable', stagger: false },
  ]

  return (
    <section
      aria-label="Hero progress summary"
      className="telemetry-card overflow-hidden rounded-3xl p-6 sm:p-8"
    >
      {/* Subtle Context Eyebrow */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D89A1]">
        <h1 className="font-sans text-xs font-medium text-[#9AA6BE]">
          Does GTA VI run on PC yet?{' '}
          <span className="text-white/20">·</span>{' '}
          <span className="font-telemetry text-[#7D89A1]">
            {daysSinceConsole}d since console launch · {daysSinceDrop}d since exe drop
          </span>
        </h1>
        <span className="font-telemetry text-[11px] text-[#6B778F]">
          {activeCount} active · {meta.dmcaNoticeCount} DMCA notices
        </span>
      </div>

      {/* Top Row: Giant Score + 3 Crisp Summary Tiles */}
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-6xl font-bold tracking-tight text-[#10E3B4] sm:text-7xl">
              {leaderScore.toFixed(1)}
            </span>
            <span className="font-display text-3xl font-semibold text-[#00D4FF] sm:text-4xl">
              %
            </span>
          </div>

          {leader && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#FBBF24]">
                <Crown className="h-3 w-3" />
                LEADER
              </span>
              <button
                id="hero-inspect-leader-btn"
                type="button"
                onClick={() => onInspectBuild(leader.id)}
                className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#F1F5FB] hover:text-[#00E5FF]"
              >
                <BuildAvatar build={leader} size="xs" />
                <span>{leader.name}</span>
              </button>
              {leader.latestRelease?.tag && (
                <span className="rounded-full border border-[#10E3B4]/30 bg-[#10E3B4]/10 px-2 py-0.5 font-telemetry text-[10px] font-medium text-[#6EE7B7]">
                  {leader.latestRelease.tag}
                </span>
              )}
              <span className="rounded-full bg-[#EDF2FA] px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#090B10]">
                {leaderEff?.activeRtOn ? 'RT on' : 'RT off'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#10E3B4]/30 bg-[#10E3B4]/10 px-2 py-0.5 font-telemetry text-[10px] font-medium text-[#34D399]">
                <Check className="h-3 w-3" />
                Playable
              </span>
            </div>
          )}
        </div>

        {/* 3 Clean Minimal Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="telemetry-panel-inset rounded-2xl px-4 py-3">
            <p className="font-display text-base font-bold text-[#F1F5FB] sm:text-lg">
              Playable
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D89A1]">Furthest milestone</p>
          </div>
          <div className="telemetry-panel-inset rounded-2xl px-4 py-3">
            <p className="font-telemetry text-base font-bold text-[#F1F5FB] sm:text-lg">
              {meta.totalTesters.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D89A1]">Testers</p>
          </div>
          <div className="telemetry-panel-inset rounded-2xl px-4 py-3">
            <p className="font-telemetry text-base font-bold text-[#F1F5FB] sm:text-lg">
              {verifiedBuilds.length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D89A1]">Builds ranked</p>
          </div>
        </div>
      </div>

      {/* Signature Interactive Milestone Progress Bar */}
      <div className="mt-8">
        {/* Floating Top-Build Avatar Markers */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="font-telemetry text-[11px] text-[#6B778F]">
            2D Menus: <strong className="text-[#34D399]">60 FPS</strong> · 3D World:{' '}
            <strong className="text-[#00E5FF]">
              {leaderEff ? `${leaderEff.avgFps} FPS` : '—'}
            </strong>{' '}
            ({leaderEff && leaderEff.vramGb > 0 ? `${leaderEff.vramGb} GB VRAM` : 'Lab'})
          </span>

          {focusedBuild && (
            <div className="flex items-center gap-2">
              <span className="hidden font-telemetry text-xs font-semibold text-[#E8EDF5] sm:inline">
                {focusedBuild.name}{' '}
                <span className="text-[#00E5FF]">| {focusedScore.toFixed(1)}%</span>
              </span>
              <div className="flex items-center -space-x-1.5">
                {topMarkers.map((b) => {
                  const isLeader = b.id === leader?.id
                  const isActive = b.id === focusedBuild.id
                  return (
                    <button
                      key={b.id}
                      type="button"
                      title={`${b.name} — ${getBuildPlayabilityScore(b, rtMode).toFixed(1)}%`}
                      onMouseEnter={() => setHoveredId(b.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => onInspectBuild(b.id)}
                      className={`relative rounded-full transition-transform hover:z-20 hover:scale-110 ${
                        isActive
                          ? 'z-10 ring-2 ring-[#00E5FF]'
                          : isLeader
                            ? 'ring-2 ring-[#10E3B4]'
                            : 'ring-2 ring-[#11141E]'
                      }`}
                    >
                      <BuildAvatar build={b} size="sm" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Main Sleek Track */}
        <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="race-bar-fill h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(4, leaderScore))}%` }}
          />
          {milestones.map((m) => (
            <span
              key={m.label}
              className="pointer-events-none absolute top-0 bottom-0 w-[1px] bg-[#090B10]/55"
              style={{ left: `${m.pct}%` }}
            />
          ))}
        </div>

        {/* Clean Milestone Labels Underneath */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {milestones.map((m) => (
              <span key={m.label} className="inline-flex items-center gap-1.5 text-[#C4CFE2]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00D4FF]" />
                <span className="font-telemetry text-[10px] text-[#00D4FF]">{m.pct}%</span>
                <span>{m.label}</span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3 font-telemetry text-[10px] text-[#7D89A1]">
            <span className="hidden sm:inline">Frame rate · Visual fidelity · Memory</span>
            <span className="text-[#9AA6BE]">100% Complete</span>
          </div>
        </div>
      </div>

      {/* Bottom Meta & CTA Footer */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs text-[#8B97AF]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5 text-[#00D4FF]" />
            <span>1440p upscaled to 4K baseline</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00D4FF]" />
            <span>{meta.totalReports.toLocaleString()} lab reports · No frame gen</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSubmitModal}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#00E5FF] px-4 py-1.5 text-xs font-semibold text-[#090B10] transition-colors hover:bg-[#4BF0FF]"
        >
          <span>Test a build</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  )
}
