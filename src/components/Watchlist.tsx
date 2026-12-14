import { useRef, useState } from 'react'
import {
  ArrowUpRight,
  Download,
  RotateCcw,
  Star,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react'
import {
  DEFAULT_DEMO_WATCHLIST,
  computePlayabilityScore,
} from '../data/builds'
import type { PortBuild, WatchlistEntry } from '../types/telemetry'

interface WatchlistProps {
  builds: PortBuild[]
  entries: WatchlistEntry[]
  onToggleStar: (build: PortBuild) => void
  onImportWatchlist: (entries: WatchlistEntry[]) => void
  onInspectBuild: (buildId: string) => void
}

export function Watchlist({
  builds,
  entries,
  onToggleStar,
  onImportWatchlist,
  onInspectBuild,
}: WatchlistProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'err'
    text: string
  } | null>(null)

  const handleExportJson = () => {
    const payload = {
      schema: 'portwatch-vi-plus-watchlist-v1',
      exportedAt: new Date().toISOString(),
      entries,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'portwatch-vi-plus-watchlist.json'
    anchor.click()
    URL.revokeObjectURL(url)
    setStatusMessage({
      kind: 'ok',
      text: `Exported ${entries.length} watchlisted build(s) to JSON.`,
    })
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as { entries?: WatchlistEntry[] } | WatchlistEntry[]
      const candidateList = Array.isArray(parsed) ? parsed : parsed.entries
      if (!Array.isArray(candidateList)) {
        throw new Error('JSON must contain an entries array.')
      }
      const validIds = new Set(builds.map((b) => b.id))
      const cleaned: WatchlistEntry[] = candidateList
        .filter((item) => item && typeof item.buildId === 'string' && validIds.has(item.buildId))
        .map((item) => ({
          buildId: item.buildId,
          starredAt:
            typeof item.starredAt === 'string' ? item.starredAt : new Date().toISOString(),
          baselineScore: Number(item.baselineScore) || 0,
          baselineFps3d: Number(item.baselineFps3d) || 0,
        }))

      onImportWatchlist(cleaned)
      setStatusMessage({
        kind: 'ok',
        text: `Imported ${cleaned.length} valid build(s) into your Watchlist.`,
      })
    } catch {
      setStatusMessage({
        kind: 'err',
        text: 'Could not parse JSON watchlist file. Please select a valid PortWatch VI+ export.',
      })
    } finally {
      e.target.value = ''
    }
  }

  const starredSet = new Set(entries.map((e) => e.buildId))
  const unstarredVerified = builds.filter(
    (b) => b.tier === 'verified' && !starredSet.has(b.id),
  )

  return (
    <section aria-label="Personal Watchlist" className="space-y-5">
      {/* Header & JSON Export/Import */}
      <div className="telemetry-card rounded-2xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#F1F5FB]">
              <Star className="h-5 w-5 fill-[#00F0FF] text-[#00F0FF]" />
              <span>Personal Watchlist</span>
            </h2>
            <p className="mt-1 text-xs text-[#8B97AF]">
              Persisted in browser localStorage. Tracks Playability Score and 3D FPS
              gains since the moment you starred each project.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="watchlist-export-btn"
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141824] px-3 py-1.5 text-xs font-semibold text-[#D5DFEF] transition-colors hover:border-[#00F0FF]/40 hover:text-[#00F0FF]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              id="watchlist-import-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141824] px-3 py-1.5 text-xs font-semibold text-[#D5DFEF] transition-colors hover:border-[#00F0FF]/40 hover:text-[#00F0FF]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        {statusMessage && (
          <div
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              statusMessage.kind === 'ok'
                ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#6EE7B7]'
                : 'border-[#FF2A85]/35 bg-[#FF2A85]/12 text-[#FF8CB9]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </div>

      {/* Starred Build Cards */}
      {entries.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {entries.map((entry) => {
            const build = builds.find((b) => b.id === entry.buildId)
            if (!build) return null
            const currentScore = computePlayabilityScore(build.subMetrics)
            const currentFps = build.telemetry.world3d.rtOff.nativeAvg
            const scoreDelta = Math.round((currentScore - entry.baselineScore) * 10) / 10
            const fpsDelta = currentFps - entry.baselineFps3d
            const starredDate = new Date(entry.starredAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })

            return (
              <div
                key={entry.buildId}
                className="telemetry-card flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => onInspectBuild(build.id)}
                        className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#F1F5FB] hover:text-[#00F0FF]"
                      >
                        <span>{build.name}</span>
                        <ArrowUpRight className="h-4 w-4 text-[#7D89A1]" />
                      </button>
                      <p className="font-telemetry text-[11px] text-[#7D89A1]">
                        {build.version} · Starred {starredDate}
                      </p>
                    </div>

                    <button
                      type="button"
                      title="Remove from Watchlist"
                      onClick={() => onToggleStar(build)}
                      className="rounded-lg border border-white/[0.08] bg-[#141824] p-2 text-[#8B97AF] transition-colors hover:border-[#FF2A85]/40 hover:text-[#FF6AA8]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Delta Metrics Since Starring */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="telemetry-panel-inset rounded-xl p-3">
                      <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#7D89A1]">
                        Playability Score
                      </span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-telemetry text-xl font-bold text-[#F1F5FB]">
                          {currentScore.toFixed(1)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 font-telemetry text-xs font-semibold ${
                            scoreDelta >= 0 ? 'text-[#00F0FF]' : 'text-[#FF6AA8]'
                          }`}
                        >
                          <TrendingUp className="h-3 w-3" />
                          {scoreDelta >= 0 ? `+${scoreDelta.toFixed(1)}` : scoreDelta.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-0.5 font-telemetry text-[10px] text-[#6B778F]">
                        Baseline: {entry.baselineScore.toFixed(1)}
                      </p>
                    </div>

                    <div className="telemetry-panel-inset rounded-xl p-3">
                      <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#7D89A1]">
                        3D Native FPS (RT Off)
                      </span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-telemetry text-xl font-bold text-[#F1F5FB]">
                          {currentFps}
                        </span>
                        <span
                          className={`font-telemetry text-xs font-semibold ${
                            fpsDelta >= 0 ? 'text-[#34D399]' : 'text-[#FF6AA8]'
                          }`}
                        >
                          {fpsDelta >= 0 ? `+${fpsDelta}` : fpsDelta} FPS
                        </span>
                      </div>
                      <p className="mt-0.5 font-telemetry text-[10px] text-[#6B778F]">
                        Baseline: {entry.baselineFps3d} FPS
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
                  <span className="text-[#8B97AF]">
                    {build.testersCount} testers · {build.medianCrashFreeMins}m stability
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectBuild(build.id)}
                    className="font-telemetry text-[11px] font-semibold text-[#00F0FF] hover:underline"
                  >
                    Open Drawer →
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="telemetry-card rounded-2xl p-8 text-center">
          <Star className="mx-auto h-8 w-8 text-[#5F6B82]" />
          <h3 className="mt-3 font-display text-base font-bold text-[#F1F5FB]">
            Your Watchlist is empty
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#8B97AF]">
            Star any build in The Race leaderboard to benchmark its progress over time,
            or load sample baseline entries below.
          </p>
          <button
            type="button"
            onClick={() => onImportWatchlist(DEFAULT_DEMO_WATCHLIST)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#00F0FF]/35 bg-[#00F0FF]/12 px-4 py-2 text-xs font-semibold text-[#00F0FF] hover:bg-[#00F0FF]/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Load Sample Watchlist</span>
          </button>
        </div>
      )}

      {/* Quick Star Bar */}
      {unstarredVerified.length > 0 && (
        <div className="telemetry-card rounded-2xl p-4">
          <p className="font-telemetry text-[11px] uppercase tracking-wider text-[#7D89A1]">
            Quick-Star Other Lab Verified Builds
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {unstarredVerified.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onToggleStar(b)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0D1018] px-3 py-1.5 text-xs font-medium text-[#C4CFE2] transition-colors hover:border-[#00F0FF]/40 hover:text-[#00F0FF]"
              >
                <Star className="h-3.5 w-3.5" />
                <span>{b.name}</span>
                <span className="font-telemetry text-[10px] text-[#7D89A1]">
                  ({computePlayabilityScore(b.subMetrics).toFixed(1)})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
