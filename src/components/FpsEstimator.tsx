import { useMemo, useState } from 'react'
import {
  AlertOctagon,
  AlertTriangle,
  Award,
  CheckCircle2,
  Cpu,
  HardDrive,
  Monitor,
  Sparkles,
  Sun,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { GPU_PROFILES, getBuildPlayabilityScore } from '../data/builds'
import type { PortBuild } from '../types/telemetry'

interface FpsEstimatorProps {
  builds: PortBuild[]
  rtOn: boolean
  onToggleRt: (v: boolean) => void
  upscaled: boolean
  onToggleUpscaled: (v: boolean) => void
  onInspectBuild: (buildId: string) => void
}

type Resolution = '1080p' | '1440p' | '4K'
type RamOption = 16 | 32 | 64
type OsOption = 'Windows 11' | 'Linux (Proton/VKD3D)'

const RES_FPS_MULT: Record<Resolution, number> = {
  '1080p': 1.32,
  '1440p': 1.0,
  '4K': 0.56,
}

const RES_VRAM_DELTA: Record<Resolution, number> = {
  '1080p': -1.4,
  '1440p': 0,
  '4K': 3.2,
}

interface BuildEstimate {
  build: PortBuild
  compatible: boolean
  incompatReason?: string
  menu2dFps: number
  avg3dFps: number
  low1PctFps: number
  estVramGb: number
  vramOverrunGb: number
  ramTight: boolean
  rtFallbackUsed: boolean
  rankScore: number
}

export function FpsEstimator({
  builds,
  rtOn,
  onToggleRt,
  upscaled,
  onToggleUpscaled,
  onInspectBuild,
}: FpsEstimatorProps) {
  const [gpuId, setGpuId] = useState<string>('rtx-4070')
  const [ramGb, setRamGb] = useState<RamOption>(32)
  const [os, setOs] = useState<OsOption>('Windows 11')
  const [resolution, setResolution] = useState<Resolution>('1440p')

  const selectedGpu = useMemo(
    () => GPU_PROFILES.find((g) => g.id === gpuId) ?? GPU_PROFILES[0],
    [gpuId],
  )

  const verifiedBuilds = useMemo(
    () => builds.filter((b) => b.tier === 'verified'),
    [builds],
  )

  const estimates: BuildEstimate[] = useMemo(() => {
    const osTag = os === 'Windows 11' ? 'Windows' : 'Linux'

    return verifiedBuilds
      .map((build): BuildEstimate => {
        const osSupported = build.hardware.includes(osTag)
        const gpuSupported = selectedGpu.isHandheld
          ? build.hardware.includes('Handheld') || build.hardware.includes('AMD')
          : build.hardware.includes(selectedGpu.vendor)

        if (!osSupported || !gpuSupported) {
          return {
            build,
            compatible: false,
            incompatReason: !osSupported
              ? `No ${osTag} backend`
              : `No ${selectedGpu.vendor} pipeline`,
            menu2dFps: 0,
            avg3dFps: 0,
            low1PctFps: 0,
            estVramGb: 0,
            vramOverrunGb: 0,
            ramTight: false,
            rtFallbackUsed: false,
            rankScore: -1,
          }
        }

        const wantRt = rtOn && selectedGpu.supportsHwRt && build.telemetry.world3d.rtOn.supported
        const rtFallbackUsed = rtOn && !wantRt
        const bucket = wantRt ? build.telemetry.world3d.rtOn : build.telemetry.world3d.rtOff

        const applyUpscale =
          upscaled && build.telemetry.world3d.supportsFrameGen && selectedGpu.supportsFrameGen

        const baseAvg = applyUpscale ? bucket.upscaledAvg : bucket.nativeAvg
        const baseLow = applyUpscale ? bucket.upscaled1Pct : bucket.native1Pct

        const vendorKey = selectedGpu.isHandheld ? 'Handheld' : selectedGpu.vendor
        const affinity = build.vendorAffinity?.[vendorKey] ?? 1.0
        const gpuMult = wantRt ? selectedGpu.rtMultiplier : selectedGpu.perfMultiplier
        const resMult = RES_FPS_MULT[resolution]
        const osMult = os === 'Linux (Proton/VKD3D)' && build.id === 'proton-leonida' ? 1.06 : 1.0

        const estVramGb = Math.max(
          4.6,
          Math.round((bucket.vramGb + RES_VRAM_DELTA[resolution]) * 10) / 10,
        )
        const vramOverrunGb = Math.max(
          0,
          Math.round((estVramGb - selectedGpu.vramGb) * 10) / 10,
        )
        const ramTight = ramGb < build.minSystemRamGb

        // Apply realistic spill penalties when VRAM or System RAM is exceeded
        const vramPenaltyAvg = vramOverrunGb > 0 ? Math.max(0.42, 1 - vramOverrunGb * 0.11) : 1.0
        const vramPenaltyLow = vramOverrunGb > 0 ? Math.max(0.28, 1 - vramOverrunGb * 0.16) : 1.0
        const ramPenaltyLow = ramTight ? 0.76 : 1.0

        const avg3dFps = Math.max(
          4,
          Math.min(144, Math.round(baseAvg * gpuMult * resMult * affinity * osMult * vramPenaltyAvg)),
        )
        const low1PctFps = Math.max(
          2,
          Math.min(
            avg3dFps - 2,
            Math.round(
              baseLow * gpuMult * resMult * affinity * osMult * vramPenaltyLow * ramPenaltyLow,
            ),
          ),
        )
        const menu2dFps = Math.min(
          120,
          Math.round(build.telemetry.menu2d.avgFps * Math.min(1.15, Math.max(0.85, gpuMult))),
        )

        const playability = getBuildPlayabilityScore(build, wantRt)
        const rankScore =
          avg3dFps * 1.15 +
          low1PctFps * 0.9 +
          playability * 0.5 -
          vramOverrunGb * 14 -
          (ramTight ? 8 : 0)

        return {
          build,
          compatible: true,
          menu2dFps,
          avg3dFps,
          low1PctFps,
          estVramGb,
          vramOverrunGb,
          ramTight,
          rtFallbackUsed,
          rankScore,
        }
      })
      .sort((a, b) => b.rankScore - a.rankScore)
  }, [verifiedBuilds, selectedGpu, ramGb, os, resolution, rtOn, upscaled])

  const compatibleEstimates = estimates.filter((e) => e.compatible)
  const bestMatch = compatibleEstimates[0]
  const anyVramBottleneck = compatibleEstimates.some((e) => e.vramOverrunGb > 0)
  const allVramBottleneck =
    compatibleEstimates.length > 0 &&
    compatibleEstimates.every((e) => e.vramOverrunGb > 0)

  const chartData = compatibleEstimates.slice(0, 6).map((e) => ({
    name: e.build.name
      .replace('victory-', 'vic-')
      .replace('VIctory-', 'VIc-'),
    '2D Menu FPS': e.menu2dFps,
    '3D Avg FPS': e.avg3dFps,
    '3D 1% Low': e.low1PctFps,
  }))

  return (
    <section aria-label="Will It Run On My PC FPS and VRAM Estimator" className="space-y-6">
      {/* Configurator Card */}
      <div className="rs-card-indigo rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-telemetry text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B1A1E8]">
              Hardware Telemetry Modeler
            </p>
            <h2 className="mt-1 font-artdeco text-3xl font-extrabold text-[#FFF9CB] sm:text-4xl">
              Will It Run On My PC?
            </h2>
            <p className="mt-1.5 text-xs text-[#A6A5BD]">
              Models 2D Menu vs. 3D Open-World throughput, VRAM spillover risk, and
              best compatibility layer from replicated community samples.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-white/[0.1] bg-[#0c0d1b] p-1">
              <button
                id="est-rt-off"
                type="button"
                onClick={() => onToggleRt(false)}
                className={`rounded-full px-3 py-1 font-telemetry text-xs font-semibold transition-colors ${
                  !rtOn ? 'bg-[#FFB2C6] text-[#111117]' : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                }`}
              >
                RT Off
              </button>
              <button
                id="est-rt-on"
                type="button"
                onClick={() => onToggleRt(true)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-telemetry text-xs font-semibold transition-colors ${
                  rtOn ? 'bg-[#FFC596] text-[#111117]' : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span>RT On</span>
              </button>
            </div>

            <div className="inline-flex rounded-full border border-white/[0.1] bg-[#0c0d1b] p-1">
              <button
                id="est-native"
                type="button"
                onClick={() => onToggleUpscaled(false)}
                className={`rounded-full px-3 py-1 font-telemetry text-xs font-semibold transition-colors ${
                  !upscaled ? 'bg-[#FFF9CB] text-[#111117]' : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                }`}
              >
                Native
              </button>
              <button
                id="est-upscaled"
                type="button"
                onClick={() => onToggleUpscaled(true)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-telemetry text-xs font-semibold transition-colors ${
                  upscaled ? 'bg-[#EEFF99] text-[#111117]' : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Upscaled / FG</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Hardware Inputs */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* GPU */}
          <div className="space-y-1.5">
            <label
              htmlFor="estimator-gpu-select"
              className="flex items-center gap-1.5 font-telemetry text-[11px] font-semibold uppercase tracking-wider text-[#A6A5BD]"
            >
              <Cpu className="h-3.5 w-3.5 text-[#FFB2C6]" />
              <span>GPU / Handheld APU</span>
            </label>
            <select
              id="estimator-gpu-select"
              value={gpuId}
              onChange={(e) => setGpuId(e.target.value)}
              className="w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 text-xs font-medium text-[#F5F5F7] focus:border-[#FFB2C6]/70 focus:outline-none"
            >
              <optgroup label="Desktop GPUs">
                {GPU_PROFILES.filter((g) => !g.isHandheld).map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#111117] text-[#F5F5F7]">
                    {g.name} · {g.vramGb} GB
                  </option>
                ))}
              </optgroup>
              <optgroup label="Handheld APUs">
                {GPU_PROFILES.filter((g) => g.isHandheld).map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#111117] text-[#F5F5F7]">
                    {g.name} · {g.vramGb} GB
                  </option>
                ))}
              </optgroup>
            </select>
            <p className="font-telemetry text-[11px] text-[#7A7996]">
              {selectedGpu.tierLabel} · {selectedGpu.vramGb} GB VRAM{' '}
              {selectedGpu.supportsHwRt ? '· HW RT' : '· No HW RT'}
            </p>
          </div>

          {/* System RAM */}
          <div className="space-y-1.5">
            <span className="flex items-center gap-1.5 font-telemetry text-[11px] font-semibold uppercase tracking-wider text-[#A6A5BD]">
              <HardDrive className="h-3.5 w-3.5 text-[#FFC596]" />
              <span>System RAM</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {([16, 32, 64] as RamOption[]).map((r) => (
                <button
                  key={r}
                  id={`estimator-ram-${r}`}
                  type="button"
                  onClick={() => setRamGb(r)}
                  className={`rounded-full border py-2 font-telemetry text-xs font-semibold transition-colors ${
                    ramGb === r
                      ? 'border-[#FFB2C6] bg-[#FFB2C6] text-[#111117]'
                      : 'border-white/[0.1] bg-[#0c0d1b] text-[#A6A5BD] hover:border-white/25 hover:text-[#FFF9CB]'
                  }`}
                >
                  {r} GB
                </button>
              ))}
            </div>
            <p className="font-telemetry text-[11px] text-[#7A7996]">
              {ramGb < 32
                ? 'Tight for full shader caches (32 GB ideal)'
                : 'Meets full translation cache budget'}
            </p>
          </div>

          {/* OS */}
          <div className="space-y-1.5">
            <span className="flex items-center gap-1.5 font-telemetry text-[11px] font-semibold uppercase tracking-wider text-[#A6A5BD]">
              <Monitor className="h-3.5 w-3.5 text-[#89F5E3]" />
              <span>Operating System</span>
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['Windows 11', 'Linux (Proton/VKD3D)'] as OsOption[]).map((opt) => (
                <button
                  key={opt}
                  id={`estimator-os-${opt.startsWith('Win') ? 'win' : 'linux'}`}
                  type="button"
                  onClick={() => setOs(opt)}
                  className={`rounded-full border px-2 py-2 text-xs font-semibold transition-colors ${
                    os === opt
                      ? 'border-[#FFB2C6] bg-[#FFB2C6] text-[#111117]'
                      : 'border-white/[0.1] bg-[#0c0d1b] text-[#A6A5BD] hover:border-white/25 hover:text-[#FFF9CB]'
                  }`}
                >
                  {opt === 'Windows 11' ? 'Windows 11' : 'Linux / Proton'}
                </button>
              ))}
            </div>
            <p className="font-telemetry text-[11px] text-[#7A7996]">
              {os === 'Windows 11'
                ? 'DX12 + Vulkan translation paths'
                : 'Vulkan / VKD3D-Proton native paths'}
            </p>
          </div>

          {/* Target Resolution */}
          <div className="space-y-1.5">
            <span className="flex items-center gap-1.5 font-telemetry text-[11px] font-semibold uppercase tracking-wider text-[#A6A5BD]">
              <Monitor className="h-3.5 w-3.5 text-[#FFDF80]" />
              <span>Target Resolution</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['1080p', '1440p', '4K'] as Resolution[]).map((res) => (
                <button
                  key={res}
                  id={`estimator-res-${res.toLowerCase()}`}
                  type="button"
                  onClick={() => setResolution(res)}
                  className={`rounded-full border py-2 font-telemetry text-xs font-semibold transition-colors ${
                    resolution === res
                      ? 'border-[#FFB2C6] bg-[#FFB2C6] text-[#111117]'
                      : 'border-white/[0.1] bg-[#0c0d1b] text-[#A6A5BD] hover:border-white/25 hover:text-[#FFF9CB]'
                  }`}
                >
                  {res}
                </button>
              ))}
            </div>
            <p className="font-telemetry text-[11px] text-[#7A7996]">
              VRAM delta:{' '}
              {RES_VRAM_DELTA[resolution] === 0
                ? 'Baseline (1440p)'
                : `${RES_VRAM_DELTA[resolution] > 0 ? '+' : ''}${RES_VRAM_DELTA[resolution]} GB`}
            </p>
          </div>
        </div>

        {/* Dynamic Warnings */}
        <div className="mt-4 space-y-2.5">
          {anyVramBottleneck && (
            <div
              className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
                allVramBottleneck
                  ? 'border-[#F4717C]/40 bg-[#321532]/75 text-[#FFD2DA]'
                  : 'border-[#FFDF80]/35 bg-[#2d251b]/70 text-[#FFF4C4]'
              }`}
            >
              <AlertOctagon
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  allVramBottleneck ? 'text-[#F4717C]' : 'text-[#FFDF80]'
                }`}
              />
              <div>
                <p className="font-semibold">
                  VRAM Bottleneck Detected on {selectedGpu.name} ({selectedGpu.vramGb} GB budget at{' '}
                  {resolution}
                  {rtOn ? ' + RT On' : ''})
                </p>
                <p className="mt-0.5 opacity-90">
                  {allVramBottleneck
                    ? 'Every compatible build exceeds your GPU memory ceiling at these settings—expect severe PCIe paging stutter or DXGI device-lost hangs. Drop to 1080p, disable RT, or try vodka / MiniXS.'
                    : 'One or more high-tier builds exceed your GPU VRAM ceiling and will incur frame-time spikes. Prioritize builds with green VRAM headroom below.'}
                </p>
              </div>
            </div>
          )}

          {rtOn && !selectedGpu.supportsHwRt && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FFC596]/35 bg-[#2b2025]/70 px-4 py-2.5 text-xs text-[#FFE5CE]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFC596]" />
              <p>
                <strong>{selectedGpu.name}</strong> lacks hardware Ray Tracing cores.
                Estimates below automatically fall back to RT-Off raster pipelines.
              </p>
            </div>
          )}

          {ramGb === 16 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FFDF80]/28 bg-[#241f1c]/70 px-4 py-2.5 text-xs text-[#F4E4B4]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFDF80]" />
              <p>
                <strong>16 GB System RAM Advisory:</strong> Full-fat shader translation
                layers allocate high commit charges during warm-up. <strong>MiniXS</strong>{' '}
                and <strong>vodka</strong> currently show the tightest memory footprints in
                PortWatch Lab.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Best Recommended Build Highlight + Chart */}
      {bestMatch && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Best Build Recommendation */}
          <div className="rs-card-plum flex flex-col justify-between rounded-[24px] p-5 sm:p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB2C6] px-3 py-1 font-telemetry text-[10px] font-bold uppercase tracking-wider text-[#111117]">
                  <Award className="h-3.5 w-3.5" />
                  Best Match For Your Rig
                </span>
                <span className="font-telemetry text-xs font-semibold text-[#FFF9CB]">
                  {getBuildPlayabilityScore(bestMatch.build, rtOn).toFixed(1)}/100
                </span>
              </div>

              <h3 className="mt-3.5 font-artdeco text-3xl font-extrabold text-[#FFF9CB]">
                {bestMatch.build.name}
              </h3>
              <p className="mt-1 text-xs text-[#C7BED4]">
                {bestMatch.build.architecture} · {bestMatch.build.version}
              </p>

              {/* 2D vs 3D Split Readout */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="telemetry-panel-inset rounded-2xl p-3.5">
                  <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#9A96B0]">
                    2D Menu Est.
                  </span>
                  <p className="mt-1 font-telemetry text-2xl font-bold text-[#99FFAA]">
                    {bestMatch.menu2dFps}{' '}
                    <span className="text-xs font-normal text-[#9A96B0]">FPS</span>
                  </p>
                </div>
                <div className="telemetry-panel-inset rounded-2xl p-3.5">
                  <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#9A96B0]">
                    3D In-Game Avg
                  </span>
                  <p className="mt-1 font-telemetry text-2xl font-bold text-[#FFF9CB]">
                    {bestMatch.avg3dFps}{' '}
                    <span className="text-xs font-normal text-[#9A96B0]">FPS</span>
                  </p>
                  <p className="font-telemetry text-[11px] text-[#FFB2C6]">
                    1% Low: {bestMatch.low1PctFps} FPS
                  </p>
                </div>
              </div>

              {/* VRAM Budget Meter */}
              <div className="mt-4 rounded-2xl border border-white/[0.07] bg-[#0c0d1b]/80 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#C7BED4]">VRAM Footprint vs. GPU Budget</span>
                  <span
                    className={`font-telemetry font-semibold ${
                      bestMatch.vramOverrunGb > 0 ? 'text-[#F4717C]' : 'text-[#99FFAA]'
                    }`}
                  >
                    {bestMatch.estVramGb.toFixed(1)} / {selectedGpu.vramGb} GB
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      bestMatch.vramOverrunGb > 0
                        ? 'rs-rose-bar'
                        : bestMatch.estVramGb / selectedGpu.vramGb > 0.85
                          ? 'rs-peach-bar'
                          : 'rs-aqua-bar'
                    }`}
                    style={{
                      width: `${Math.min(100, (bestMatch.estVramGb / selectedGpu.vramGb) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <button
              id="estimator-inspect-best-btn"
              type="button"
              onClick={() => onInspectBuild(bestMatch.build.id)}
              className="rs-pill-pink mt-5 w-full py-2.5 text-xs font-bold tracking-wide"
            >
              Inspect {bestMatch.build.name} Telemetry Drawer →
            </button>
          </div>

          {/* Bar Chart comparing 2D vs 3D Avg vs 3D 1% Low */}
          <div className="rs-card-indigo rounded-[24px] p-5 sm:p-6 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
                  Estimated FPS by Build
                </h3>
                <p className="text-xs text-[#A6A5BD]">
                  {selectedGpu.name} · {resolution} — 2D menu frames separated cleanly from 3D open-world avg &amp; 1% lows
                </p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
                >
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tick={{ fill: '#C7BED4', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#8A89A6', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111117',
                      border: '1px solid rgba(255,178,198,0.28)',
                      borderRadius: '14px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '12px',
                      color: '#F5F5F7',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                  />
                  <Bar dataKey="2D Menu FPS" fill="#3a3960" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="3D Avg FPS" fill="#FFC596" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="3D 1% Low" fill="#FFB2C6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Full Compatible Matrix */}
      <div className="rs-card-indigo overflow-hidden rounded-[24px]">
        <div className="border-b border-white/[0.08] bg-[#18182d]/80 px-5 py-3.5">
          <h3 className="font-artdeco text-xl font-extrabold text-[#FFF9CB]">
            Per-Build Hardware Compatibility Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] bg-[#0c0d1b] font-telemetry text-[10px] uppercase tracking-wider text-[#8A89A6]">
                <th className="px-5 py-3">Build</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">2D Menu</th>
                <th className="px-4 py-3">3D Avg</th>
                <th className="px-4 py-3">3D 1% Low</th>
                <th className="px-4 py-3">Est. VRAM</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {estimates.map((e, idx) => (
                <tr key={e.build.id} className="transition-colors hover:bg-white/[0.03]">
                  <td className="px-5 py-3">
                    <div className="font-artdeco text-base font-bold text-[#FFF9CB]">
                      {e.build.name}
                    </div>
                    <div className="text-[11px] text-[#A6A5BD]">
                      {e.build.architecture}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {!e.compatible ? (
                      <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 font-telemetry text-[10px] text-[#A6A5BD]">
                        {e.incompatReason}
                      </span>
                    ) : e.vramOverrunGb > 0 ? (
                      <span className="rounded-full bg-[#F4717C]/18 px-2.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#FFB2C6]">
                        VRAM OVER +{e.vramOverrunGb.toFixed(1)} GB
                      </span>
                    ) : idx === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB2C6] px-2.5 py-0.5 font-telemetry text-[10px] font-bold text-[#111117]">
                        <CheckCircle2 className="h-3 w-3" />
                        RECOMMENDED
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#99FFAA]/15 px-2.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#99FFAA]">
                        COMPATIBLE
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-telemetry text-[#A6A5BD]">
                    {e.compatible ? `${e.menu2dFps} FPS` : '—'}
                  </td>
                  <td className="px-4 py-3 font-telemetry font-bold text-[#FFF9CB]">
                    {e.compatible ? `${e.avg3dFps} FPS` : '—'}
                  </td>
                  <td className="px-4 py-3 font-telemetry text-[#FFB2C6]">
                    {e.compatible ? `${e.low1PctFps} FPS` : '—'}
                  </td>
                  <td className="px-4 py-3 font-telemetry">
                    {e.compatible ? (
                      <span
                        className={
                          e.vramOverrunGb > 0 ? 'font-semibold text-[#F4717C]' : 'text-[#E4E2F0]'
                        }
                      >
                        {e.estVramGb.toFixed(1)} GB
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onInspectBuild(e.build.id)}
                      className="font-telemetry text-[11px] font-semibold text-[#FFB2C6] transition-colors hover:text-[#FFF9CB]"
                    >
                      Details →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
