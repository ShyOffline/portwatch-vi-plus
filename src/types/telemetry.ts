export type VerificationTier = 'verified' | 'unverified' | 'dmca'

export type HardwareTag =
  | 'NVIDIA'
  | 'AMD'
  | 'Intel'
  | 'Windows'
  | 'Linux'
  | 'Handheld'

export type ArchitectureType =
  | 'Rust Compatibility Layer'
  | 'C++ Static Recompilation'
  | 'DX12 Shader Translation'
  | 'VKD3D-Proton Translation'
  | 'Zig Vulkan Loader'

export type SaveSupportLevel = 'Full Local Saves' | 'Quicksave Only' | 'Volatile / None'

export type LightingAccuracy = 'High (PBR + GI)' | 'Moderate (Baked GI)' | 'Partial (Shadow Artifacts)' | 'Minimal'

export interface SubMetrics {
  bootMenus: number // 0-100 (weight 15%)
  renderingLighting: number // 0-100 (weight 25%)
  frameRate3d: number // 0-100 (weight 25%)
  audioInput: number // 0-100 (weight 15%)
  stabilitySaves: number // 0-100 (weight 20%)
}

export interface ModeFpsTelemetry {
  nativeAvg: number
  native1Pct: number
  upscaledAvg: number
  upscaled1Pct: number
  vramGb: number
}

export interface BuildHistoryPoint {
  date: string // e.g. 'Nov 22'
  score: number
  fps3d: number
}

export interface KnownBug {
  id: string
  category: 'GFX' | 'MEM' | 'CRASH' | 'AUDIO' | 'SAVE' | 'SEC'
  severity: 'High' | 'Medium' | 'Low'
  summary: string
}

export interface DmcaRecord {
  takedownDate: string
  authority: string
  forksImpacted: number
  reason: string
  successorIds: string[]
}

export interface PortBuild {
  id: string
  name: string
  version: string
  maintainer: string
  summary: string
  tier: VerificationTier
  quarantineNote?: string
  architecture: ArchitectureType
  repoStatus: 'Public Clean-Room' | 'Public Mirror' | 'Private / Closed' | 'DMCA Tombstone'
  hardware: HardwareTag[]
  testersCount: number
  sampleCount: number
  lastUpdated: string // ISO date string
  lastUpdatedLabel: string
  subMetrics: SubMetrics
  shadersTranslated: number
  shadersTotal: number
  saveSupport: SaveSupportLevel
  lightingAccuracy: LightingAccuracy
  linuxSupportNote: string
  minSystemRamGb: number
  medianCrashFreeMins: number
  telemetry: {
    menu2d: {
      avgFps: number
      status: 'Playable' | 'Stuttery' | 'Boot Only'
    }
    world3d: {
      status: 'Early Playable' | 'Ingame (Rough)' | 'Menu Only' | 'Archived'
      supportsFrameGen: boolean
      rtOff: ModeFpsTelemetry
      rtOn: ModeFpsTelemetry & { supported: boolean }
    }
  }
  history: BuildHistoryPoint[]
  knownBugs: KnownBug[]
  dmca?: DmcaRecord
  vendorAffinity?: {
    NVIDIA: number
    AMD: number
    Intel: number
    Handheld: number
  }
}

export interface GpuProfile {
  id: string
  name: string
  vendor: 'NVIDIA' | 'AMD' | 'Intel' | 'Handheld'
  tierLabel: string
  vramGb: number
  perfMultiplier: number // Relative to RTX 4070 1440p baseline (1.0)
  rtMultiplier: number // 0 if no hardware RT
  supportsHwRt: boolean
  supportsFrameGen: boolean
  isHandheld?: boolean
}

export type ChangeEventType = 'score_jump' | 'benchmark' | 'repo_status' | 'dmca'

export interface ChangeFeedEvent {
  id: string
  type: ChangeEventType
  timestamp: string
  relativeTime: string
  buildId: string
  buildName: string
  title: string
  detail: string
  deltaLabel?: string
  deltaPositive?: boolean
  successorNames?: string[]
}

export interface OfficialRadarItem {
  id: string
  date: string
  source: string
  confidence: 'Confirmed Filing' | 'Datamine' | 'Industry Report' | 'Rumor'
  headline: string
  detail: string
}

export interface WatchlistEntry {
  buildId: string
  starredAt: string
  baselineScore: number
  baselineFps3d: number
}

export interface BenchmarkSubmission {
  buildId: string
  gpuName: string
  os: 'Windows 11' | 'Linux (Proton/VKD3D)' | 'SteamOS / Handheld'
  rtEnabled: boolean
  upscaled: boolean
  fps3dAvg: number
  fps3dLow: number
  vramGb: number
  crashFreeMins: number
  milestones: {
    bootsToTitle: boolean
    menuInputStable: boolean
    world3dLoads: boolean
    characterControl: boolean
    audioSynced: boolean
    saveLoadVerified: boolean
  }
  notes: string
}

export type ActiveTab = 'race' | 'estimator' | 'compare' | 'feed' | 'watchlist'
export type SortOption = 'score' | 'fps3d' | 'vram' | 'updated'
