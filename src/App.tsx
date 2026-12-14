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
  WatchlistEntry,
} from './types/telemetry'

const WATCHLIST_STORAGE_KEY = 'portwatch_vi_plus_watchlist_v2'

function loadInitialWatchlist(validIds: Set<string>): WatchlistEntry[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY)
    if (raw === null) return DEFAULT_DEMO_WATCHLIST
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const cleaned = parsed.filter(
        (e) => e && typeof e.buildId === 'string' && validIds.has(e.buildId),
      )
      return cleaned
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

  // Global rendering telemetry filters shared across Leaderboard, Estimator, and Comparator
  const [rtOn, setRtOn] = useState(false)
  const [upscaled, setUpscaled] = useState(false)

  // Expanded build row & pinned comparison builds (real top 3 verified PortWatch Lab leaders)
  const [expandedBuildId, setExpandedBuildId] = useState<string | null>('vodka')
  const [compareIds, setCompareIds] = useState<string[]>([
    'vodka',
    'cnf',
    'larp-amd',
  ])

  // Track user-submitted local events so live sync doesn't wipe them
  const [localReports, setLocalReports] = useState<ChangeFeedEvent[]>([])

  // Benchmark submission modal state
  const [submitModalOpen, setSubmitModalOpen] = useState(false)
  const [submitTargetBuildId, setSubmitTargetBuildId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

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
            `Live telemetry synced from ${live.meta.sourceRepo} & GitHub API (${live.meta.totalTesters.toLocaleString()} testers · ${live.builds.length} projects).`,
          )
        }
      } catch {
        if (manual) {
          setToast(
            'Could not reach GitHub live feeds right now — displaying the latest synced real snapshot.',
          )
        }
      } finally {
        setIsSyncing(false)
      }
    },
    [localReports],
  )

  // Automatically fetch live PortWatch VI + GitHub repo metadata on initial mount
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
        // Keep bundled live snapshot if offline or rate-limited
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
          baselineScore: getBuildPlayabilityScore(build, false),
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
      `Lab report recorded for ${target.name}: ${nextSamples} samples (Score ${updatedScore.toFixed(1)}/100)${promoted ? ' — Promoted to Lab Verified!' : ''}`,
    )
  }

  return (
    <div className="min-h-screen bg-[#0A0B0F] text-[#E8EDF5]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        compareCount={compareIds.length}
        watchlistCount={watchlist.length}
        feedCount={feedEvents.length}
        sourceMode={meta.sourceMode}
        isSyncing={isSyncing}
        onSyncNow={() => void syncLiveTelemetry(true)}
        onOpenSubmitModal={() => handleOpenLogModal()}
      />

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6 lg:py-6">
        <DisclaimerBanner />

        {activeTab === 'race' && (
          <HeroTelemetry
            builds={builds}
            meta={meta}
            rtOn={rtOn}
            onInspectBuild={handleInspectBuild}
          />
        )}

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_316px]">
          <div className="min-w-0">
            {activeTab === 'race' && (
              <Leaderboard
                builds={builds}
                rtOn={rtOn}
                onToggleRt={setRtOn}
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
            )}

            {activeTab === 'estimator' && (
              <FpsEstimator
                builds={builds}
                rtOn={rtOn}
                onToggleRt={setRtOn}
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
                rtOn={rtOn}
                onToggleRt={setRtOn}
                upscaled={upscaled}
                onToggleUpscaled={setUpscaled}
              />
            )}

            {activeTab === 'feed' && (
              <ChangeFeed
                events={feedEvents}
                onInspectBuild={handleInspectBuild}
              />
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
          </div>

          {/* Official PC Port Radar & Live News Sidebar */}
          <div className="xl:sticky xl:top-20">
            <OfficialRadar items={radarItems} />
          </div>
        </div>
      </main>

      <footer className="mt-10 border-t border-white/[0.07] bg-[#08090D]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-5 text-xs text-[#6B778F] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-display text-[#C4CFE2]">PortWatch VI+</strong> ·
            MIT License · Live community telemetry sourced from{' '}
            <a
              href="https://github.com/4lwayz/portwatch-vi"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00F0FF] hover:underline"
            >
              4lwayz/portwatch-vi
            </a>{' '}
            &amp; GitHub REST API · Not affiliated with Rockstar Games or Take-Two.
          </p>
          <p className="font-telemetry text-[11px]">
            Zero game files hosted · Clean-room benchmarks only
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
          className="animate-drawer fixed right-4 bottom-4 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-[#00F0FF]/35 bg-[#0D131D]/95 px-4 py-3 text-xs text-[#E8EDF5] shadow-2xl backdrop-blur-md"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00F0FF]" />
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="ml-1 text-[#7D89A1] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
