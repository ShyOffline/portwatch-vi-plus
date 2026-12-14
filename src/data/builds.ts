import liveSnapshotRaw from './liveSnapshot.json'
import {
  type RawLiveSnapshot,
  VERIFIED_TESTER_THRESHOLD,
  transformLiveSnapshot,
} from '../services/portwatchAdapter'
import type {
  GpuProfile,
  PortBuild,
  SubMetrics,
  WatchlistEntry,
} from '../types/telemetry'

export { VERIFIED_TESTER_THRESHOLD }

export const CONSOLE_LAUNCH_DATE = '2026-11-19T00:00:00Z'

export const SCORE_WEIGHTS: Record<
  keyof SubMetrics,
  { label: string; shortLabel: string; weight: number }
> = {
  bootMenus: { label: 'Boot & Menus', shortLabel: 'Boot/UI', weight: 0.15 },
  renderingLighting: {
    label: '3D Rendering & Lighting',
    shortLabel: '3D Render',
    weight: 0.25,
  },
  frameRate3d: {
    label: 'Frame Rate (3D In-Game)',
    shortLabel: '3D FPS',
    weight: 0.25,
  },
  audioInput: { label: 'HUD & World Fidelity', shortLabel: 'HUD/World', weight: 0.15 },
  stabilitySaves: {
    label: 'Stability / Works Share',
    shortLabel: 'Stability',
    weight: 0.2,
  },
}

export function computeWeightedSubScore(m: SubMetrics): number {
  const weighted =
    m.bootMenus * SCORE_WEIGHTS.bootMenus.weight +
    m.renderingLighting * SCORE_WEIGHTS.renderingLighting.weight +
    m.frameRate3d * SCORE_WEIGHTS.frameRate3d.weight +
    m.audioInput * SCORE_WEIGHTS.audioInput.weight +
    m.stabilitySaves * SCORE_WEIGHTS.stabilitySaves.weight
  return Math.round(weighted * 10) / 10
}

export function resolveBuildRtOn(
  build: PortBuild,
  mode: 'best' | 'on' | 'off' | boolean,
): boolean {
  if (typeof mode === 'boolean') return mode
  if (mode === 'on') return true
  if (mode === 'off') return false
  // 'best': pick whichever mode has the higher verified PortWatch Lab score
  const sOff = build.labScoreRtOff ?? 0
  const sOn = build.telemetry.world3d.rtOn.supported ? (build.labScoreRtOn ?? 0) : 0
  return sOn > sOff
}

/**
 * Returns the authoritative PortWatch Lab playability score (0-100) for the active
 * RT mode ('best' | 'on' | 'off' | boolean), falling back to weighted sub-metrics.
 */
export function getBuildPlayabilityScore(
  build: PortBuild,
  mode: 'best' | 'on' | 'off' | boolean = 'best',
): number {
  const rtOn = resolveBuildRtOn(build, mode)
  if (rtOn && build.labScoreRtOn != null && build.labScoreRtOn > 0) {
    return build.labScoreRtOn
  }
  if (!rtOn && build.labScoreRtOff != null && build.labScoreRtOff > 0) {
    return build.labScoreRtOff
  }
  if (build.labScoreRtOff != null && build.labScoreRtOff > 0) return build.labScoreRtOff
  if (build.labScoreRtOn != null && build.labScoreRtOn > 0) return build.labScoreRtOn
  return computeWeightedSubScore(build.subMetrics)
}

export function computePlayabilityScore(
  input: SubMetrics | PortBuild,
  mode: 'best' | 'on' | 'off' | boolean = 'best',
): number {
  if ('subMetrics' in input) {
    return getBuildPlayabilityScore(input, mode)
  }
  return computeWeightedSubScore(input)
}

export function getEffectiveTelemetry(
  build: PortBuild,
  mode: 'best' | 'on' | 'off' | boolean,
  upscaled: boolean,
): {
  avgFps: number
  low1Pct: number
  vramGb: number
  rtSupported: boolean
  activeRtOn: boolean
  upscaledApplied: boolean
  score: number
} {
  const wantRt = resolveBuildRtOn(build, mode)
  const useRt = wantRt && build.telemetry.world3d.rtOn.supported
  const bucket = useRt
    ? build.telemetry.world3d.rtOn
    : build.telemetry.world3d.rtOff
  const useUpscale = upscaled && build.telemetry.world3d.supportsFrameGen
  return {
    avgFps: useUpscale ? bucket.upscaledAvg : bucket.nativeAvg,
    low1Pct: useUpscale ? bucket.upscaled1Pct : bucket.native1Pct,
    vramGb: bucket.vramGb,
    rtSupported: build.telemetry.world3d.rtOn.supported,
    activeRtOn: useRt,
    upscaledApplied: useUpscale,
    score: getBuildPlayabilityScore(build, mode),
  }
}

// Real, current December 2026 snapshot hydrated immediately before live fetch finishes
export const BUNDLED_SNAPSHOT = liveSnapshotRaw as unknown as RawLiveSnapshot
export const INITIAL_LIVE_DATASET = transformLiveSnapshot(BUNDLED_SNAPSHOT, 'snapshot')

export const EXECUTABLE_DROP_DATE = INITIAL_LIVE_DATASET.meta.exeReleasedAt
export const INITIAL_BUILDS = INITIAL_LIVE_DATASET.builds
export const INITIAL_CHANGE_FEED = INITIAL_LIVE_DATASET.changeFeed
export const OFFICIAL_RADAR_ITEMS = INITIAL_LIVE_DATASET.officialRadar

export const GPU_PROFILES: GpuProfile[] = [
  {
    id: 'rtx-5090',
    name: 'NVIDIA RTX 5090',
    vendor: 'NVIDIA',
    tierLabel: 'Flagship Desktop',
    vramGb: 32,
    perfMultiplier: 2.15,
    rtMultiplier: 2.35,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rtx-5080',
    name: 'NVIDIA RTX 5080',
    vendor: 'NVIDIA',
    tierLabel: 'Enthusiast Desktop',
    vramGb: 16,
    perfMultiplier: 1.56,
    rtMultiplier: 1.65,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rtx-4090',
    name: 'NVIDIA RTX 4090',
    vendor: 'NVIDIA',
    tierLabel: 'Enthusiast Desktop',
    vramGb: 24,
    perfMultiplier: 1.72,
    rtMultiplier: 1.82,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rtx-5070',
    name: 'NVIDIA RTX 5070',
    vendor: 'NVIDIA',
    tierLabel: 'Upper Midrange',
    vramGb: 12,
    perfMultiplier: 1.24,
    rtMultiplier: 1.32,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rx-9070-xt',
    name: 'AMD RX 9070 XT',
    vendor: 'AMD',
    tierLabel: 'Upper Midrange',
    vramGb: 16,
    perfMultiplier: 1.34,
    rtMultiplier: 1.18,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rtx-4070',
    name: 'NVIDIA RTX 4070',
    vendor: 'NVIDIA',
    tierLabel: 'PortWatch Lab Baseline',
    vramGb: 12,
    perfMultiplier: 1.0,
    rtMultiplier: 1.0,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rx-7800-xt',
    name: 'AMD RX 7800 XT',
    vendor: 'AMD',
    tierLabel: 'Midrange Desktop',
    vramGb: 16,
    perfMultiplier: 1.04,
    rtMultiplier: 0.78,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'arc-b580',
    name: 'Intel Arc B580',
    vendor: 'Intel',
    tierLabel: 'Mainstream Desktop',
    vramGb: 12,
    perfMultiplier: 0.76,
    rtMultiplier: 0.68,
    supportsHwRt: true,
    supportsFrameGen: true,
  },
  {
    id: 'rtx-3060',
    name: 'NVIDIA RTX 3060 12GB',
    vendor: 'NVIDIA',
    tierLabel: 'Entry Desktop',
    vramGb: 12,
    perfMultiplier: 0.62,
    rtMultiplier: 0.48,
    supportsHwRt: true,
    supportsFrameGen: false,
  },
  {
    id: 'gtx-1660',
    name: 'NVIDIA GTX 1660',
    vendor: 'NVIDIA',
    tierLabel: 'Legacy 6GB Desktop',
    vramGb: 6,
    perfMultiplier: 0.36,
    rtMultiplier: 0,
    supportsHwRt: false,
    supportsFrameGen: false,
  },
  {
    id: 'legion-go-2',
    name: 'Lenovo Legion Go 2 (Z2 Extreme)',
    vendor: 'Handheld',
    tierLabel: 'Handheld APU · 32GB Shared',
    vramGb: 10,
    perfMultiplier: 0.48,
    rtMultiplier: 0.25,
    supportsHwRt: true,
    supportsFrameGen: true,
    isHandheld: true,
  },
  {
    id: 'rog-ally-x',
    name: 'ASUS ROG Ally X (Z1 Extreme)',
    vendor: 'Handheld',
    tierLabel: 'Handheld APU · 24GB Shared',
    vramGb: 8,
    perfMultiplier: 0.39,
    rtMultiplier: 0.18,
    supportsHwRt: true,
    supportsFrameGen: true,
    isHandheld: true,
  },
]

// Default starter watchlist pointing to real leading PortWatch Lab builds
export const DEFAULT_DEMO_WATCHLIST: WatchlistEntry[] = [
  {
    buildId: 'vodka',
    starredAt: '2026-12-06T12:00:00Z',
    baselineScore: 81.4,
    baselineFps3d: 24,
  },
  {
    buildId: 'cnf',
    starredAt: '2026-12-04T12:00:00Z',
    baselineScore: 79.2,
    baselineFps3d: 22,
  },
]
