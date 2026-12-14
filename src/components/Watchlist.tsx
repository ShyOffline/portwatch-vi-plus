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
  getBuildPlayabilityScore,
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
      <div className="rs-card-indigo rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-telemetry text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B1A1E8]">
              Tracked Projects
            </p>
            <h2 className="mt-1 flex items-center gap-2 font-artdeco text-3xl font-extrabold text-[#FFF9CB] sm:text-4xl">
              <Star className="h-5 w-5 fill-[#FFDF80] text-[#FFDF80]" />
              <span>Personal Watchlist</span>
            </h2>
            <p className="mt-1 text-xs text-[#A6A5BD]">
              Persisted in browser localStorage. Tracks Playability Score and 3D FPS
              gains since the moment you starred each project.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="watchlist-export-btn"
              type="button"
              onClick={handleExportJson}
              className="rs-pill-outline inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              id="watchlist-import-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rs-pill-outline inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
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
            className={`mt-3 rounded-2xl border px-3.5 py-2.5 text-xs ${
              statusMessage.kind === 'ok'
                ? 'border-[#99FFAA]/35 bg-[#142e25]/70 text-[#99FFAA]'
                : 'border-[#F4717C]/40 bg-[#321532]/75 text-[#FFB2C6]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </div>

      {/* Starred Build Cards */}
      {entries.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {entries.map((entry, idx) => {
            const build = builds.find((b) => b.id === entry.buildId)
            if (!build) return null
            const currentScore = getBuildPlayabilityScore(build, false)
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
                className={`${idx % 2 === 0 ? 'rs-card-plum' : 'rs-card-cobalt'} podium-card flex flex-col justify-between rounded-[24px] p-5`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => onInspectBuild(build.id)}
                        className="inline-flex items-center gap-1.5 font-artdeco text-2xl font-extrabold text-[#FFF9CB] transition-colors hover:text-[#FFB2C6]"
                      >
                        <span>{build.name}</span>
                        <ArrowUpRight className="h-4 w-4 text-[#A6A5BD]" />
                      </button>
                      <p className="font-telemetry text-[11px] text-[#A6A5BD]">
                        {build.version} · Starred {starredDate}
                      </p>
                    </div>

                    <button
                      type="button"
                      title="Remove from Watchlist"
                      onClick={() => onToggleStar(build)}
                      className="rounded-full border border-white/[0.1] bg-[#0c0d1b] p-2 text-[#A6A5BD] transition-colors hover:border-[#F4717C]/50 hover:text-[#FFB2C6]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Delta Metrics Since Starring */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="telemetry-panel-inset rounded-2xl p-3.5">
                      <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#9A96B0]">
                        Playability Score
                      </span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-telemetry text-xl font-bold text-[#FFF9CB]">
                          {currentScore.toFixed(1)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 font-telemetry text-xs font-semibold ${
                            scoreDelta >= 0 ? 'text-[#FFC596]' : 'text-[#F4717C]'
                          }`}
                        >
                          <TrendingUp className="h-3 w-3" />
                          {scoreDelta >= 0 ? `+${scoreDelta.toFixed(1)}` : scoreDelta.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-0.5 font-telemetry text-[10px] text-[#7A7996]">
                        Baseline: {entry.baselineScore.toFixed(1)}
                      </p>
                    </div>

                    <div className="telemetry-panel-inset rounded-2xl p-3.5">
                      <span className="font-telemetry text-[10px] uppercase tracking-wider text-[#9A96B0]">
                        3D Native FPS (RT Off)
                      </span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-telemetry text-xl font-bold text-[#FFF9CB]">
                          {currentFps}
                        </span>
                        <span
                          className={`font-telemetry text-xs font-semibold ${
                            fpsDelta >= 0 ? 'text-[#99FFAA]' : 'text-[#F4717C]'
                          }`}
                        >
                          {fpsDelta >= 0 ? `+${fpsDelta}` : fpsDelta} FPS
                        </span>
                      </div>
                      <p className="mt-0.5 font-telemetry text-[10px] text-[#7A7996]">
                        Baseline: {entry.baselineFps3d} FPS
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs">
                  <span className="text-[#A6A5BD]">
                    {build.testersCount} testers · {build.medianCrashFreeMins}m stability
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectBuild(build.id)}
                    className="font-telemetry text-[11px] font-semibold text-[#FFB2C6] transition-colors hover:text-[#FFF9CB]"
                  >
                    Open Drawer →
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rs-card-indigo rounded-[24px] p-8 text-center">
          <Star className="mx-auto h-8 w-8 text-[#7A7996]" />
          <h3 className="mt-3 font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
            Your Watchlist is Empty
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#A6A5BD]">
            Star any build in Active PC Ports to benchmark its progress over time,
            or load sample baseline entries below.
          </p>
          <button
            type="button"
            onClick={() => onImportWatchlist(DEFAULT_DEMO_WATCHLIST)}
            className="rs-pill-pink mt-4 inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Load Sample Watchlist</span>
          </button>
        </div>
      )}

      {/* Quick Star Bar */}
      {unstarredVerified.length > 0 && (
        <div className="rs-card-indigo rounded-[24px] p-5">
          <p className="font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]">
            Quick-Star Other Lab Verified Builds
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {unstarredVerified.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onToggleStar(b)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#0c0d1b] px-3.5 py-1.5 text-xs font-medium text-[#E4E2F0] transition-colors hover:border-[#FFDF80]/60 hover:text-[#FFDF80]"
              >
                <Star className="h-3.5 w-3.5" />
                <span>{b.name}</span>
                <span className="font-telemetry text-[10px] text-[#8A89A6]">
                  ({getBuildPlayabilityScore(b, false).toFixed(1)})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
