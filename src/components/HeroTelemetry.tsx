import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  Layers,
  Monitor,
  Skull,
} from 'lucide-react'
import {
  CONSOLE_LAUNCH_DATE,
  EXECUTABLE_DROP_DATE,
  computePlayabilityScore,
} from '../data/builds'
import type { PortBuild } from '../types/telemetry'

interface HeroTelemetryProps {
  builds: PortBuild[]
  onInspectBuild: (buildId: string) => void
}

function getDaysElapsed(isoStart: string, nowMs: number): number {
  const diff = nowMs - new Date(isoStart).getTime()
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

export function HeroTelemetry({ builds, onInspectBuild }: HeroTelemetryProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const verifiedBuilds = builds.filter((b) => b.tier === 'verified')
  const activeBuilds = builds.filter((b) => b.tier !== 'dmca')
  const dmcaBuilds = builds.filter((b) => b.tier === 'dmca')

  const leader = [...verifiedBuilds].sort(
    (a, b) => computePlayabilityScore(b.subMetrics) - computePlayabilityScore(a.subMetrics),
  )[0]

  const leaderScore = leader ? computePlayabilityScore(leader.subMetrics) : 0
  const totalSamples = verifiedBuilds.reduce((acc, b) => acc + b.sampleCount, 0)
  const totalDmcaForks = dmcaBuilds.reduce(
    (acc, b) => acc + (b.dmca?.forksImpacted ?? 0),
    0,
  )

  const daysSinceConsole = getDaysElapsed(CONSOLE_LAUNCH_DATE, nowMs)
  const daysSinceDrop = getDaysElapsed(EXECUTABLE_DROP_DATE, nowMs)

  const top3dNative = Math.max(
    ...verifiedBuilds.map((b) => b.telemetry.world3d.rtOff.nativeAvg),
  )
  const top3dUpscaled = Math.max(
    ...verifiedBuilds.map((b) => b.telemetry.world3d.rtOff.upscaledAvg),
  )
  const avg2dMenu = Math.round(
    verifiedBuilds.reduce((acc, b) => acc + b.telemetry.menu2d.avgFps, 0) /
      Math.max(1, verifiedBuilds.length),
  )

  return (
    <section
      aria-label="Hero status telemetry"
      className="telemetry-card relative overflow-hidden rounded-2xl p-5 sm:p-6 lg:p-7"
    >
      {/* Top Row: Question + Unambiguous Verdict */}
      <div className="flex flex-col gap-4 border-b border-white/[0.07] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 font-telemetry text-[11px] uppercase tracking-wider text-[#7F8BA4]">
            <span>LIVE COMMUNITY TELEMETRY</span>
            <span className="text-white/20">/</span>
            <span>{totalSamples.toLocaleString()} VERIFIED LAB SAMPLES</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F3F7FD] sm:text-3xl lg:text-[34px] lg:leading-tight">
            Does GTA VI run on PC yet?
          </h1>
          <p className="max-w-2xl text-sm text-[#94A0B8]">
            Unofficial compatibility layers boot cleanly into 2D menus and reach
            early interactive free-roam in Vice City, but VRAM spikes, RT
            overhead, and crash stability remain far short of a retail PC port.
          </p>
        </div>

        {/* Unambiguous Verdict Readout */}
        <div className="flex flex-col items-start gap-2 rounded-xl border border-[#00F0FF]/25 bg-[#0D131D] px-4 py-3.5 lg:min-w-[300px] lg:items-end">
          <span className="font-telemetry text-[10px] font-medium uppercase tracking-[0.14em] text-[#8B97AF]">
            CURRENT LAB VERDICT
          </span>
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00F0FF] shadow-[0_0_10px_#00F0FF]" />
            <span className="font-telemetry text-base font-bold tracking-wide text-[#00F0FF] sm:text-lg">
              BOOTABLE / EARLY PLAYABLE
            </span>
          </div>
          {leader && (
            <button
              id="hero-inspect-leader-btn"
              type="button"
              onClick={() => onInspectBuild(leader.id)}
              className="font-telemetry text-xs text-[#9AA6BE] transition-colors hover:text-[#00F0FF]"
            >
              Leader: <span className="font-semibold text-[#E8EDF5]">{leader.name}</span>{' '}
              ({leaderScore.toFixed(1)}/100) →
            </button>
          )}
        </div>
      </div>

      {/* Explicit 2D Menu vs 3D Open-World Split */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* 2D Menu Panel */}
        <div className="telemetry-panel-inset rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-[#10B981]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C4CFE2]">
                2D Menus &amp; UI Layer
              </span>
            </div>
            <span className="rounded bg-[#10B981]/15 px-2 py-0.5 font-telemetry text-[11px] font-semibold text-[#34D399]">
              PLAYABLE · ~{avg2dMenu} FPS
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all duration-500"
              style={{ width: '94%' }}
            />
          </div>
          <p className="mt-2.5 text-xs text-[#8B97AF]">
            Title screen, settings, controller mapping, and Leonida pause map run
            smoothly across all {verifiedBuilds.length} Lab Verified builds.
          </p>
        </div>

        {/* 3D Open-World Panel */}
        <div className="telemetry-panel-inset rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#00F0FF]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C4CFE2]">
                3D Open-World (Vice City)
              </span>
            </div>
            <span className="rounded bg-[#00F0FF]/12 px-2 py-0.5 font-telemetry text-[11px] font-semibold text-[#00F0FF]">
              EARLY PLAYABLE · {top3dNative} FPS NATIVE / {top3dUpscaled} FG
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-[#00F0FF] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round(leaderScore))}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-[#8B97AF]">
            1440p RT-Off baseline (RTX 4070 / RX 7800 XT). 1% lows hold 25–27 FPS;
            enabling Hardware RT drops native output to 11–28 FPS.
          </p>
        </div>
      </div>

      {/* 5 Live Telemetry Counters */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="telemetry-panel-inset rounded-xl px-3.5 py-3">
          <div className="flex items-center justify-between text-[11px] text-[#7D89A1]">
            <span>Since Console Launch</span>
            <Clock className="h-3.5 w-3.5 text-[#5F6B82]" />
          </div>
          <p className="mt-1.5 font-telemetry text-xl font-bold text-[#F1F5FB]">
            {daysSinceConsole}d
          </p>
          <p className="mt-0.5 font-telemetry text-[11px] text-[#6B778F]">
            Nov 19, 2026
          </p>
        </div>

        <div className="telemetry-panel-inset rounded-xl px-3.5 py-3">
          <div className="flex items-center justify-between text-[11px] text-[#7D89A1]">
            <span>Since Exe Drop</span>
            <Flame className="h-3.5 w-3.5 text-[#F59E0B]" />
          </div>
          <p className="mt-1.5 font-telemetry text-xl font-bold text-[#F1F5FB]">
            {daysSinceDrop}d
          </p>
          <p className="mt-0.5 font-telemetry text-[11px] text-[#6B778F]">
            Nov 21, 2026
          </p>
        </div>

        <div className="telemetry-panel-inset rounded-xl px-3.5 py-3">
          <div className="flex items-center justify-between text-[11px] text-[#7D89A1]">
            <span>Active Projects</span>
            <Cpu className="h-3.5 w-3.5 text-[#00F0FF]" />
          </div>
          <p className="mt-1.5 font-telemetry text-xl font-bold text-[#F1F5FB]">
            {activeBuilds.length}
          </p>
          <p className="mt-0.5 font-telemetry text-[11px] text-[#6B778F]">
            {activeBuilds.length - verifiedBuilds.length} quarantined
          </p>
        </div>

        <div className="telemetry-panel-inset rounded-xl px-3.5 py-3">
          <div className="flex items-center justify-between text-[11px] text-[#7D89A1]">
            <span>Verified Lab Builds</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
          </div>
          <p className="mt-1.5 font-telemetry text-xl font-bold text-[#00F0FF]">
            {verifiedBuilds.length}
          </p>
          <p className="mt-0.5 font-telemetry text-[11px] text-[#6B778F]">
            25+ testers each
          </p>
        </div>

        <div className="telemetry-panel-inset col-span-2 rounded-xl px-3.5 py-3 sm:col-span-1">
          <div className="flex items-center justify-between text-[11px] text-[#7D89A1]">
            <span>DMCA Tombstones</span>
            <Skull className="h-3.5 w-3.5 text-[#FF2A85]" />
          </div>
          <p className="mt-1.5 font-telemetry text-xl font-bold text-[#FF2A85]">
            {dmcaBuilds.length}
          </p>
          <p className="mt-0.5 font-telemetry text-[11px] text-[#6B778F]">
            {totalDmcaForks.toLocaleString()} forks swept
          </p>
        </div>
      </div>
    </section>
  )
}
