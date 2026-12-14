import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { ChangeFeed } from './components/ChangeFeed'
import { Comparator } from './components/Comparator'
import { DisclaimerBanner } from './components/DisclaimerBanner'
import { FpsEstimator } from './components/FpsEstimator'
import { HeroTelemetry } from './components/HeroTelemetry'
import { Leaderboard } from './components/Leaderboard'
import { Navbar } from './components/Navbar'
import { OfficialRadar } from './components/OfficialRadar'
import { SubmitModal } from './components/SubmitModal'
import { Watchlist } from './components/Watchlist'
import {
  BUNDLED_SNAPSHOT,
  DEFAULT_DEMO_WATCHLIST,
  INITIAL_LIVE_DATASET,
  VERIFIED_TESTER_THRESHOLD,
  computeWeightedSubScore,
  getBuildPlayabilityScore,
} from './data/builds'
import { fetchLivePortwatchDataset } from './services/liveSync'
import type {
  ActiveTab,
  BenchmarkSubmission,
  ChangeFeedEvent,
  LiveTelemetryMeta,
  OfficialRadarItem,
  PortBuild,
  RtMode,
  WatchlistEntry,
} from './types/telemetry'

const WATCHLIST_STORAGE_KEY = 'portwatch_vi_plus_watchlist_v2'

function loadInitialWatchlist(validIds: Set<string>): WatchlistEntry[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY)
    if (raw === null) return DEFAULT_DEMO_WATCHLIST
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (e) => e && typeof e.buildId === 'string' && validIds.has(e.buildId),
      )
    }
  } catch {
    // Fallback if storage is unavailable
  }
  return DEFAULT_DEMO_WATCHLIST
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('race')
  const [meta, setMeta] = useState<LiveTelemetryMeta>(INITIAL_LIVE_DATASET.meta)
  const [builds, setBuilds] = useState<PortBuild[]>(INITIAL_LIVE_DATASET.builds)
  const [feedEvents, setFeedEvents] = useState<ChangeFeedEvent[]>(
    INITIAL_LIVE_DATASET.changeFeed,
  )
  const [radarItems, setRadarItems] = useState<OfficialRadarItem[]>(
    INITIAL_LIVE_DATASET.officialRadar,
  )
  const [isSyncing, setIsSyncing] = useState(false)

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() =>
    loadInitialWatchlist(new Set(INITIAL_LIVE_DATASET.builds.map((b) => b.id))),
  )

  // Default to 'best' mode (matching PortWatch VI), with instant RT on / RT off switching
  const [rtMode, setRtMode] = useState<RtMode>('best')
  const [upscaled, setUpscaled] = useState(false)

  // Start collapsed so first-paint Race page is calm and airy; click any build to inspect release notes & splits
  const [expandedBuildId, setExpandedBuildId] = useState<string | null>(null)
  const [compareIds, setCompareIds] = useState<string[]>([
    'vodka',
    'cnf',
    'larp-amd',
  ])

  const [localReports, setLocalReports] = useState<ChangeFeedEvent[]>([])
  const [submitModalOpen, setSubmitModalOpen] = useState(false)
  const [submitTargetBuildId, setSubmitTargetBuildId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const rtOnBool = rtMode === 'on'
  const handleToggleRtBool = (on: boolean) => setRtMode(on ? 'on' : 'off')

  const syncLiveTelemetry = useCallback(
    async (manual = false) => {
      setIsSyncing(true)
      try {
        const live = await fetchLivePortwatchDataset(
          BUNDLED_SNAPSHOT.githubRepos ?? {},
          manual,
        )
        setMeta(live.meta)
        setBuilds(live.builds)
        setFeedEvents([...localReports, ...live.changeFeed])
        setRadarItems(live.officialRadar)
        if (manual) {
          setToast(
            `Live data synced from ${live.meta.sourceRepo} & GitHub (${live.meta.totalTesters.toLocaleString()} testers · ${live.builds.length} projects).`,
          )
        }
      } catch {
        if (manual) {
          setToast(
            'Could not reach GitHub live feeds right now — displaying the latest synced snapshot.',
          )
        }
      } finally {
        setIsSyncing(false)
      }
    },
    [localReports],
  )

  useEffect(() => {
    let cancelled = false
    fetchLivePortwatchDataset(BUNDLED_SNAPSHOT.githubRepos ?? {}, false)
      .then((live) => {
        if (cancelled) return
        setMeta(live.meta)
        setBuilds(live.builds)
        setFeedEvents((prev) => {
          const localOnly = prev.filter((e) => e.id.startsWith('evt-user-'))
          return [...localOnly, ...live.changeFeed]
        })
        setRadarItems(live.officialRadar)
      })
      .catch(() => {
        // Keep bundled live snapshot if offline
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(watchlist))
    } catch {
      // Ignore storage quota errors
    }
  }, [watchlist])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const starredIds = useMemo(
    () => new Set(watchlist.map((w) => w.buildId)),
    [watchlist],
  )

  const handleToggleStar = (build: PortBuild) => {
    setWatchlist((prev) => {
      const exists = prev.some((e) => e.buildId === build.id)
      if (exists) {
        return prev.filter((e) => e.buildId !== build.id)
      }
      return [
        {
          buildId: build.id,
          starredAt: new Date().toISOString(),
          baselineScore: getBuildPlayabilityScore(build, 'best'),
          baselineFps3d: build.telemetry.world3d.rtOff.nativeAvg,
        },
        ...prev,
      ]
    })
  }

  const handleToggleCompare = (buildId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(buildId)) {
        return prev.length > 2 ? prev.filter((id) => id !== buildId) : prev
      }
      if (prev.length >= 3) return prev
      return [...prev, buildId]
    })
  }

  const handleInspectBuild = (buildId: string) => {
    setActiveTab('race')
    setExpandedBuildId(buildId)
    window.requestAnimationFrame(() => {
      const el = document.getElementById(`build-row-${buildId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    })
  }

  const handleOpenLogModal = (buildId?: string) => {
    setSubmitTargetBuildId(buildId ?? null)
    setSubmitModalOpen(true)
  }

  const handleSubmitReport = (submission: BenchmarkSubmission) => {
    const target = builds.find((b) => b.id === submission.buildId)
    if (!target) return

    const nextSamples = target.sampleCount + 1
    const nextTesters = target.testersCount + 1
    const blend = 1 / Math.min(nextSamples, 20)

    const nextWorld3d = {
      ...target.telemetry.world3d,
      rtOff: { ...target.telemetry.world3d.rtOff },
      rtOn: { ...target.telemetry.world3d.rtOn },
    }

    const targetBucket =
      submission.rtEnabled && nextWorld3d.rtOn.supported
        ? nextWorld3d.rtOn
        : nextWorld3d.rtOff

    if (submission.upscaled && nextWorld3d.supportsFrameGen) {
      targetBucket.upscaledAvg =
        Math.round((targetBucket.upscaledAvg * (1 - blend) + submission.fps3dAvg * blend) * 10) / 10
      targetBucket.upscaled1Pct =
        Math.round((targetBucket.upscaled1Pct * (1 - blend) + submission.fps3dLow * blend) * 10) / 10
    } else {
      targetBucket.nativeAvg =
        Math.round((targetBucket.nativeAvg * (1 - blend) + submission.fps3dAvg * blend) * 10) / 10
      targetBucket.native1Pct =
        Math.round((targetBucket.native1Pct * (1 - blend) + submission.fps3dLow * blend) * 10) / 10
    }
    targetBucket.vramGb =
      Math.round((targetBucket.vramGb * (1 - blend) + submission.vramGb * blend) * 10) / 10

    const milestoneScoreBonus =
      (submission.milestones.world3dLoads ? 0.3 : -0.4) +
      (submission.milestones.saveLoadVerified ? 0.5 : 0) +
      (submission.milestones.audioSynced ? 0.2 : -0.2)

    const nextSubMetrics = {
      ...target.subMetrics,
      frameRate3d: Math.min(
        100,
        Math.max(
          0,
          Math.round(
            target.subMetrics.frameRate3d * (1 - blend) +
              Math.min(100, (submission.fps3dAvg / 34) * 100) * blend,
          ),
        ),
      ),
      stabilitySaves: Math.min(
        100,
        Math.max(
          0,
          Math.round(
            target.subMetrics.stabilitySaves * (1 - blend) +
              Math.min(100, submission.crashFreeMins * 1.25 + milestoneScoreBonus * 10) * blend,
          ),
        ),
      ),
    }

    const promoted =
      target.tier === 'unverified' &&
      target.repoStatus !== 'DMCA Tombstone' &&
      nextTesters >= VERIFIED_TESTER_THRESHOLD

    const nextTier = promoted ? 'verified' : target.tier
    const currentScore = getBuildPlayabilityScore(target, submission.rtEnabled)
    const subComputed = computeWeightedSubScore(nextSubMetrics)
    const updatedScore =
      Math.round((currentScore * (1 - blend) + Math.max(currentScore - 2, subComputed) * blend) * 10) / 10

    const nextHistory = [...target.history]
    if (nextHistory.length > 0) {
      nextHistory[nextHistory.length - 1] = {
        date: 'Today',
        score: updatedScore,
        fps3d: nextWorld3d.rtOff.nativeAvg,
      }
    }

    const updatedBuild: PortBuild = {
      ...target,
      tier: nextTier,
      quarantineNote: promoted ? undefined : target.quarantineNote,
      testersCount: nextTesters,
      sampleCount: nextSamples,
      lastUpdated: new Date().toISOString(),
      lastUpdatedLabel: 'Just now',
      labScoreRtOff: !submission.rtEnabled ? updatedScore : target.labScoreRtOff,
      labScoreRtOn: submission.rtEnabled ? updatedScore : target.labScoreRtOn,
      medianCrashFreeMins: Math.round(
        target.medianCrashFreeMins * (1 - blend) + submission.crashFreeMins * blend,
      ),
      subMetrics: nextSubMetrics,
      telemetry: {
        ...target.telemetry,
        world3d: nextWorld3d,
      },
      history: nextHistory,
    }

    setBuilds((prev) =>
      prev.map((build) => (build.id === submission.buildId ? updatedBuild : build)),
    )
    setMeta((prev) => ({
      ...prev,
      totalTesters: prev.totalTesters + 1,
      totalReports: prev.totalReports + 1,
    }))

    const newEvent: ChangeFeedEvent = {
      id: `evt-user-${Date.now()}`,
      type: 'benchmark',
      timestamp: new Date().toISOString(),
      relativeTime: 'Just now',
      buildId: target.id,
      buildName: target.name,
      title: `Community lab report logged (${submission.gpuName} · ${submission.os})`,
      detail: `${submission.fps3dAvg} FPS 3D avg (${submission.fps3dLow} 1% low) at ${submission.vramGb.toFixed(1)} GB VRAM, ${submission.crashFreeMins}m crash-free (${submission.rtEnabled ? 'RT On' : 'RT Off'}, ${submission.upscaled ? 'Upscaled/FG' : 'Native'}).${submission.notes ? ` Note: ${submission.notes}` : ''}`,
      deltaLabel: `${submission.fps3dAvg} FPS 3D · #${nextSamples}`,
      deltaPositive: true,
    }

    setLocalReports((prev) => [newEvent, ...prev])
    setFeedEvents((prev) => [newEvent, ...prev])
    setToast(
      `Lab report recorded for ${target.name}: ${nextSamples} samples (Score ${updatedScore.toFixed(1)}%)${promoted ? ' — Promoted to Ranked!' : ''}`,
    )
  }

  return (
    <div className="min-h-screen bg-[#111117] text-[#F5F5F7]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        compareCount={compareIds.length}
        watchlistCount={watchlist.length}
        feedCount={feedEvents.length}
        totalTesters={meta.totalTesters}
        syncedAt={meta.syncedAt}
        sourceMode={meta.sourceMode}
        isSyncing={isSyncing}
        onSyncNow={() => void syncLiveTelemetry(true)}
        onOpenSubmitModal={() => handleOpenLogModal()}
      />

      {/* Spacious Centered Editorial Container */}
      <main className="mx-auto max-w-[1060px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        {activeTab === 'race' && (
          <>
            <HeroTelemetry
              builds={builds}
              meta={meta}
              rtMode={rtMode}
              onInspectBuild={handleInspectBuild}
              onOpenEstimator={() => setActiveTab('estimator')}
              onOpenSubmitModal={() => handleOpenLogModal()}
            />

            <DisclaimerBanner />

            <Leaderboard
              builds={builds}
              rtMode={rtMode}
              onChangeRtMode={setRtMode}
              upscaled={upscaled}
              onToggleUpscaled={setUpscaled}
              expandedBuildId={expandedBuildId}
              onToggleExpand={(id) =>
                setExpandedBuildId((prev) => (prev === id ? null : id))
              }
              starredIds={starredIds}
              onToggleStar={handleToggleStar}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onLogReport={(id) => handleOpenLogModal(id)}
            />
          </>
        )}

        {activeTab === 'estimator' && (
          <FpsEstimator
            builds={builds}
            rtOn={rtOnBool}
            onToggleRt={handleToggleRtBool}
            upscaled={upscaled}
            onToggleUpscaled={setUpscaled}
            onInspectBuild={handleInspectBuild}
          />
        )}

        {activeTab === 'compare' && (
          <Comparator
            builds={builds}
            compareIds={compareIds}
            onSetCompareIds={setCompareIds}
            rtOn={rtOnBool}
            onToggleRt={handleToggleRtBool}
            upscaled={upscaled}
            onToggleUpscaled={setUpscaled}
          />
        )}

        {activeTab === 'feed' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
            <ChangeFeed
              events={feedEvents}
              onInspectBuild={handleInspectBuild}
            />
            <div className="lg:sticky lg:top-28">
              <OfficialRadar items={radarItems} />
            </div>
          </div>
        )}

        {activeTab === 'watchlist' && (
          <Watchlist
            builds={builds}
            entries={watchlist}
            onToggleStar={handleToggleStar}
            onImportWatchlist={setWatchlist}
            onInspectBuild={handleInspectBuild}
          />
        )}
      </main>

      {/* Understated Rockstar-Style Centered Editorial Footer */}
      <footer className="mt-16 border-t border-white/[0.07] bg-[#0c0d1b]">
        <div className="mx-auto flex max-w-[1060px] flex-col items-center gap-4 px-4 py-9 text-center sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
              VI<span className="text-[#FFB2C6]">+</span>
            </span>
            <span className="font-telemetry text-[11px] uppercase tracking-[0.22em] text-[#B1A1E8]">
              PORTWATCH COMMUNITY TELEMETRY
            </span>
          </div>

          <a
            href="https://github.com/ShyOffline/portwatch-vi-plus"
            target="_blank"
            rel="noopener noreferrer"
            className="rs-pill-outline px-6 py-2 text-xs font-semibold"
          >
            View Open-Source Repository on GitHub
          </a>

          <p className="max-w-2xl text-xs leading-relaxed text-[#8A89A6]">
            Independent open-source tracker under the MIT License. Live community data
            synced every 2 hours from{' '}
            <a
              href="https://github.com/4lwayz/portwatch-vi"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#FFB2C6] hover:text-[#FFF9CB] hover:underline"
            >
              4lwayz/portwatch-vi
            </a>
            , GitHub Releases, GitHub DMCA, and live news feeds. Not affiliated with or
            endorsed by Rockstar Games or Take-Two Interactive. Zero game files hosted.
          </p>
        </div>
      </footer>

      {submitModalOpen && (
        <SubmitModal
          key={submitTargetBuildId ?? 'default'}
          isOpen={submitModalOpen}
          builds={builds}
          initialBuildId={submitTargetBuildId}
          onClose={() => setSubmitModalOpen(false)}
          onSubmit={handleSubmitReport}
        />
      )}

      {toast && (
        <div
          role="status"
          className="animate-drawer fixed right-4 bottom-4 z-50 flex max-w-md items-center gap-2.5 rounded-2xl border border-[#FFB2C6]/45 bg-[#18182d]/95 px-4 py-3 text-xs text-[#FFF9CB] shadow-2xl backdrop-blur-md"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FFB2C6]" />
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="ml-1 text-[#A6A5BD] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
