export type VerificationTier = 'verified' | 'unverified' | 'dmca'

export type HardwareTag =
  | 'NVIDIA'
  | 'AMD'
  | 'Intel'
  | 'Windows'
  | 'Linux'
  | 'Handheld'

export type ArchitectureType =
  | 'D3D12 Compatibility Layer'
  | 'Rust Compatibility Layer'
  | 'C++ / HLSL Translation'
  | 'Static Recompilation'
  | 'GDK Runtime Shim'

export type SaveSupportLevel = 'Full Local Saves' | 'Quicksave / Partial' | 'Volatile / Unknown'

export type LightingAccuracy =
  | 'High (PBR + GI)'
  | 'Close to Console'
  | 'Partial (Minor Glitches)'
  | 'Early / Unlit'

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
  ramGb?: number
  fpsRange?: [number, number]
  labScore?: number
  reports?: number
}

export interface BuildHistoryPoint {
  date: string
  score: number
  fps3d: number
}

export interface KnownBug {
  id: string
  category: 'GFX' | 'MEM' | 'CRASH' | 'AUDIO' | 'SAVE' | 'SEC' | 'INFO'
  severity: 'High' | 'Medium' | 'Low'
  summary: string
}

export interface DmcaRecord {
  takedownDate: string
  authority: string
  forksImpacted: number
  reason: string
  noticeUrl?: string | null
  successorIds: string[]
}

export interface VendorSplit {
  reports: number
  fps: number
}

export interface LatestRelease {
  tag: string
  name: string
  publishedAt: string | null
  htmlUrl: string | null
  highlights: string[]
}

export interface PortBuild {
  id: string
  name: string
  version: string
  maintainer: string
  repoSlug?: string | null
  repoUrl?: string | null
  avatarUrl?: string | null
  githubStars?: number | null
  githubForks?: number | null
  githubLanguage?: string | null
  latestRelease?: LatestRelease | null
  summary: string
  tier: VerificationTier
  quarantineNote?: string
  architecture: ArchitectureType
  repoStatus: 'Active Public Repo' | 'Self-Hosted Git' | 'No Public Repo' | 'Retired' | 'DMCA Tombstone'
  hardware: HardwareTag[]
  testersCount: number
  sampleCount: number
  withEvidenceCount?: number
  worksShare?: number | null // 0-1
  crashesPerHour?: number | null
  lastUpdated: string // ISO date string
  lastUpdatedLabel: string
  labScoreRtOff?: number | null
  labScoreRtOn?: number | null
  subMetrics: SubMetrics
  shadersTranslated: number
  shadersTotal: number
  saveSupport: SaveSupportLevel
  lightingAccuracy: LightingAccuracy
  linuxSupportNote: string
  minSystemRamGb: number
  medianCrashFreeMins: number
  byVendor?: Record<string, VendorSplit>
  byOs?: Record<string, VendorSplit>
  visualFeatures?: Record<string, number>
  telemetry: {
    menu2d: {
      avgFps: number
      status: 'Playable' | 'Stuttery' | 'Boot Only'
    }
    world3d: {
      status: 'Lab Playable' | 'Early Playable' | 'Testing' | 'Archived'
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
  perfMultiplier: number
  rtMultiplier: number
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
  externalUrl?: string | null
  successorNames?: string[]
}

export interface OfficialRadarItem {
  id: string
  date: string
  source: string
  confidence: 'Confirmed Filing' | 'News' | 'Industry Report' | 'Security'
  headline: string
  detail: string
  url?: string | null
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

export interface LiveTelemetryMeta {
  sourceMode: 'live' | 'snapshot'
  sourceRepo: string
  syncedAt: string
  communityUpdated: string | null
  trackerUpdated: string | null
  referenceSpec: string
  exeReleasedAt: string
  totalTesters: number
  totalReports: number
  dmcaNoticeCount: number
  globalHistory: {
    date: string
    leader: number
    top3: number
    leaderId: string
    tracked: number
  }[]
}

export interface LiveTelemetryDataset {
  meta: LiveTelemetryMeta
  builds: PortBuild[]
  changeFeed: ChangeFeedEvent[]
  officialRadar: OfficialRadarItem[]
}

export type ActiveTab = 'race' | 'estimator' | 'compare' | 'feed' | 'watchlist'
export type SortOption = 'score' | 'fps3d' | 'vram' | 'updated'
export type RtMode = 'best' | 'on' | 'off'

