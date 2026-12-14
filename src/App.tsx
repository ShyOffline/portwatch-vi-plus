import { useEffect, useMemo, useState } from 'react'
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
  DEFAULT_DEMO_WATCHLIST,
  INITIAL_BUILDS,
  INITIAL_CHANGE_FEED,
  VERIFIED_TESTER_THRESHOLD,
  computePlayabilityScore,
} from './data/builds'
import type {
  ActiveTab,
  BenchmarkSubmission,
  ChangeFeedEvent,
  PortBuild,
  WatchlistEntry,
} from './types/telemetry'

const WATCHLIST_STORAGE_KEY = 'portwatch_vi_plus_watchlist_v1'

function loadInitialWatchlist(): WatchlistEntry[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY)
    if (raw === null) return DEFAULT_DEMO_WATCHLIST
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed
  } catch {
    // Fallback if storage is unavailable
  }
  return DEFAULT_DEMO_WATCHLIST
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('race')
  const [builds, setBuilds] = useState<PortBuild[]>(INITIAL_BUILDS)
  const [feedEvents, setFeedEvents] = useState<ChangeFeedEvent[]>(INITIAL_CHANGE_FEED)
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(loadInitialWatchlist)

  // Global rendering telemetry filters shared across Leaderboard, Estimator, and Comparator
  const [rtOn, setRtOn] = useState(false)
  const [upscaled, setUpscaled] = useState(false)

  // Expanded build row & pinned comparison builds (default top 3 verified)
  const [expandedBuildId, setExpandedBuildId] = useState<string | null>('vicelayer-rs')
  const [compareIds, setCompareIds] = useState<string[]>([
    'vicelayer-rs',
    'victory-nv',
    'proton-leonida',
  ])

  // Benchmark submission modal state
  const [submitModalOpen, setSubmitModalOpen] = useState(false)
  const [submitTargetBuildId, setSubmitTargetBuildId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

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
          baselineScore: computePlayabilityScore(build.subMetrics),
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
    const blend = 1 / Math.min(nextSamples, 18)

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
      targetBucket.upscaledAvg = Math.round(
        targetBucket.upscaledAvg * (1 - blend) + submission.fps3dAvg * blend,
      )
      targetBucket.upscaled1Pct = Math.round(
        targetBucket.upscaled1Pct * (1 - blend) + submission.fps3dLow * blend,
      )
    } else {
      targetBucket.nativeAvg = Math.round(
        targetBucket.nativeAvg * (1 - blend) + submission.fps3dAvg * blend,
      )
      targetBucket.native1Pct = Math.round(
        targetBucket.native1Pct * (1 - blend) + submission.fps3dLow * blend,
      )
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
              Math.min(100, submission.fps3dAvg * 1.85) * blend,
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
      target.repoStatus === 'Public Clean-Room' &&
      nextTesters >= VERIFIED_TESTER_THRESHOLD

    const nextTier = promoted ? 'verified' : target.tier
    const updatedScore = computePlayabilityScore(nextSubMetrics)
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
        onOpenSubmitModal={() => handleOpenLogModal()}
      />

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6 lg:py-6">
        <DisclaimerBanner />

        {activeTab === 'race' && (
          <HeroTelemetry builds={builds} onInspectBuild={handleInspectBuild} />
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

          {/* Official PC Port Radar Sidebar */}
          <div className="xl:sticky xl:top-20">
            <OfficialRadar />
          </div>
        </div>
      </main>

      <footer className="mt-10 border-t border-white/[0.07] bg-[#08090D]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-5 text-xs text-[#6B778F] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-display text-[#C4CFE2]">PortWatch VI+</strong> ·
            Independent telemetry tracker · MIT License · Not affiliated with Rockstar
            Games or Take-Two Interactive.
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
