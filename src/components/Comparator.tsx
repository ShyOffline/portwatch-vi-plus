import { CheckCircle2, Plus, Sparkles, Sun, X } from 'lucide-react'
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import {
  SCORE_WEIGHTS,
  computePlayabilityScore,
  getEffectiveTelemetry,
} from '../data/builds'
import type { PortBuild, SubMetrics } from '../types/telemetry'

interface ComparatorProps {
  builds: PortBuild[]
  compareIds: string[]
  onSetCompareIds: (ids: string[]) => void
  rtOn: boolean
  onToggleRt: (val: boolean) => void
  upscaled: boolean
  onToggleUpscaled: (val: boolean) => void
}

const SLOT_COLORS = ['#00F0FF', '#FF2A85', '#10B981']

export function Comparator({
  builds,
  compareIds,
  onSetCompareIds,
  rtOn,
  onToggleRt,
  upscaled,
  onToggleUpscaled,
}: ComparatorProps) {
  const selectedBuilds = compareIds
    .map((id) => builds.find((b) => b.id === id))
    .filter((b): b is PortBuild => Boolean(b))

  const handleChangeSlot = (slotIdx: number, newBuildId: string) => {
    const next = [...compareIds]
    next[slotIdx] = newBuildId
    // Ensure uniqueness
    const unique = Array.from(new Set(next))
    onSetCompareIds(unique)
  }

  const handleRemoveSlot = (buildId: string) => {
    if (compareIds.length <= 2) return
    onSetCompareIds(compareIds.filter((id) => id !== buildId))
  }

  const handleAddThirdSlot = () => {
    if (compareIds.length >= 3) return
    const nextCandidate = builds.find((b) => !compareIds.includes(b.id))
    if (nextCandidate) {
      onSetCompareIds([...compareIds, nextCandidate.id])
    }
  }

  const metricKeys = Object.keys(SCORE_WEIGHTS) as (keyof SubMetrics)[]
  const radarData = metricKeys.map((key) => {
    const row: Record<string, string | number> = {
      metric: SCORE_WEIGHTS[key].shortLabel,
    }
    selectedBuilds.forEach((b) => {
      row[b.name] = b.subMetrics[key]
    })
    return row
  })

  const bestScore = Math.max(
    ...selectedBuilds.map((b) => computePlayabilityScore(b.subMetrics)),
  )
  const best3dAvg = Math.max(
    ...selectedBuilds.map((b) => getEffectiveTelemetry(b, rtOn, upscaled).avgFps),
  )
  const lowestVram = Math.min(
    ...selectedBuilds
      .map((b) => getEffectiveTelemetry(b, rtOn, upscaled).vramGb)
      .filter((v) => v > 0),
  )
  const bestStability = Math.max(
    ...selectedBuilds.map((b) => b.medianCrashFreeMins),
  )

  return (
    <section aria-label="Side-by-Side Build Comparator" className="space-y-5">
      {/* Header + Slot Pickers */}
      <div className="telemetry-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F1F5FB]">
              Side-by-Side Build Comparator
            </h2>
            <p className="mt-1 text-xs text-[#8B97AF]">
              Compare 2 or 3 tracked projects across sub-metrics, 3D FPS, VRAM,
              lighting fidelity, Linux support, and verification tier.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0B0E15] p-0.5">
              <button
                type="button"
                onClick={() => onToggleRt(false)}
                className={`rounded-md px-2.5 py-1 font-telemetry text-xs font-medium ${
                  !rtOn ? 'bg-[#192030] text-[#00F0FF]' : 'text-[#7D89A1]'
                }`}
              >
                RT Off
              </button>
              <button
                type="button"
                onClick={() => onToggleRt(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-telemetry text-xs font-medium ${
                  rtOn ? 'bg-[#FF2A85]/20 text-[#FF7AB4]' : 'text-[#7D89A1]'
                }`}
              >
                <Sun className="h-3 w-3" />
                <span>RT On</span>
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0B0E15] p-0.5">
              <button
                type="button"
                onClick={() => onToggleUpscaled(false)}
                className={`rounded-md px-2.5 py-1 font-telemetry text-xs font-medium ${
                  !upscaled ? 'bg-[#192030] text-[#00F0FF]' : 'text-[#7D89A1]'
                }`}
              >
                Native
              </button>
              <button
                type="button"
                onClick={() => onToggleUpscaled(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-telemetry text-xs font-medium ${
                  upscaled ? 'bg-[#00F0FF]/18 text-[#00F0FF]' : 'text-[#7D89A1]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Upscaled / FG</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2–3 Slot Selectors */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {selectedBuilds.map((build, idx) => (
            <div
              key={`${build.id}-${idx}`}
              className="telemetry-panel-inset flex items-center gap-2 rounded-xl p-3"
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: SLOT_COLORS[idx] }}
              />
              <select
                id={`compare-slot-${idx}`}
                aria-label={`Build slot ${idx + 1}`}
                value={build.id}
                onChange={(e) => handleChangeSlot(idx, e.target.value)}
                className="w-full min-w-0 bg-transparent text-xs font-semibold text-[#F1F5FB] focus:outline-none"
              >
                {builds.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                    disabled={
                      option.id !== build.id && compareIds.includes(option.id)
                    }
                    className="bg-[#0E1119] text-[#E8EDF5]"
                  >
                    {option.name} ({option.tier.toUpperCase()})
                  </option>
                ))}
              </select>
              {selectedBuilds.length > 2 && (
                <button
                  type="button"
                  aria-label={`Remove ${build.name} from comparison`}
                  onClick={() => handleRemoveSlot(build.id)}
                  className="rounded p-1 text-[#7D89A1] hover:bg-white/[0.06] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}

          {selectedBuilds.length < 3 && (
            <button
              id="add-third-compare-slot-btn"
              type="button"
              onClick={handleAddThirdSlot}
              className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.14] bg-[#0D1017] p-3 text-xs font-semibold text-[#94A0B8] transition-colors hover:border-[#00F0FF]/40 hover:text-[#00F0FF]"
            >
              <Plus className="h-4 w-4" />
              <span>Add 3rd Build to Compare</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Row: Radar Chart + Head-to-Head Category Winners */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Sub-metric Radar */}
        <div className="telemetry-card rounded-2xl p-5 lg:col-span-7">
          <h3 className="font-display text-sm font-bold text-[#F1F5FB]">
            5-Axis Sub-Metric Telemetry Profile
          </h3>
          <p className="mt-0.5 text-xs text-[#7D89A1]">
            Visual overlap across Boot/UI, 3D Render, 3D FPS, Audio/Input, and Stability
          </p>
          <div className="mt-2 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="68%">
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#C4CFE2', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A0C12',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {selectedBuilds.map((b, idx) => (
                  <Radar
                    key={b.id}
                    name={b.name}
                    dataKey={b.name}
                    stroke={SLOT_COLORS[idx]}
                    fill={SLOT_COLORS[idx]}
                    fillOpacity={0.14}
                    strokeWidth={2}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Winners Quick Summary */}
        <div className="telemetry-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div>
            <h3 className="font-display text-sm font-bold text-[#F1F5FB]">
              Head-to-Head Category Leaders
            </h3>
            <p className="mt-0.5 text-xs text-[#7D89A1]">
              Highlights top performer among your {selectedBuilds.length} selected builds
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                {
                  label: 'Highest Overall Score',
                  winner: selectedBuilds.find(
                    (b) => computePlayabilityScore(b.subMetrics) === bestScore,
                  ),
                  value: `${bestScore.toFixed(1)} / 100`,
                  accent: 'text-[#00F0FF]',
                },
                {
                  label: `Fastest 3D FPS (${rtOn ? 'RT On' : 'RT Off'})`,
                  winner: selectedBuilds.find(
                    (b) => getEffectiveTelemetry(b, rtOn, upscaled).avgFps === best3dAvg,
                  ),
                  value: `${best3dAvg} FPS`,
                  accent: 'text-[#00F0FF]',
                },
                {
                  label: 'Lowest VRAM Footprint',
                  winner: selectedBuilds.find(
                    (b) => getEffectiveTelemetry(b, rtOn, upscaled).vramGb === lowestVram,
                  ),
                  value: Number.isFinite(lowestVram) ? `${lowestVram.toFixed(1)} GB` : '—',
                  accent: 'text-[#34D399]',
                },
                {
                  label: 'Longest Session Stability',
                  winner: selectedBuilds.find(
                    (b) => b.medianCrashFreeMins === bestStability,
                  ),
                  value: bestStability > 0 ? `${bestStability} min` : '—',
                  accent: 'text-[#FBBF24]',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="telemetry-panel-inset flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#7D89A1]">{item.label}</p>
                    <p className="truncate font-display text-xs font-semibold text-[#F1F5FB]">
                      {item.winner?.name ?? '—'}
                    </p>
                  </div>
                  <span className={`shrink-0 font-telemetry text-xs font-bold ${item.accent}`}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 font-telemetry text-[10px] text-[#6B778F]">
            All telemetry updates live with RT On/Off and Native/Upscaled toggles above.
          </p>
        </div>
      </div>

      {/* Full-Width Comparison Matrix Table */}
      <div className="telemetry-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] bg-[#141926]/80">
                  <th className="px-4 py-3 font-telemetry text-[10px] uppercase tracking-wider text-[#7D89A1]">
                    Telemetry Metric
                  </th>
                  {selectedBuilds.map((b, idx) => (
                    <th key={b.id} className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: SLOT_COLORS[idx] }}
                        />
                        <span className="font-display text-sm font-bold text-[#F1F5FB]">
                          {b.name}
                        </span>
                      </div>
                      <span className="font-telemetry text-[10px] text-[#7D89A1]">
                        {b.version}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">Verification Tier</td>
                  {selectedBuilds.map((b) => (
                    <td key={b.id} className="px-4 py-3 font-telemetry">
                      {b.tier === 'verified' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#00F0FF]/12 px-2 py-0.5 text-[11px] font-semibold text-[#00F0FF]">
                          <CheckCircle2 className="h-3 w-3" />
                          Lab Verified ({b.testersCount})
                        </span>
                      ) : b.tier === 'unverified' ? (
                        <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FBBF24]">
                          Quarantined ({b.testersCount})
                        </span>
                      ) : (
                        <span className="rounded bg-[#FF2A85]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FF6AA8]">
                          DMCA Tombstone
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">
                    Playability Score (0–100)
                  </td>
                  {selectedBuilds.map((b) => {
                    const s = computePlayabilityScore(b.subMetrics)
                    const isBest = s === bestScore
                    return (
                      <td
                        key={b.id}
                        className={`px-4 py-3 font-telemetry text-sm font-bold ${
                          isBest ? 'text-[#00F0FF]' : 'text-[#E8EDF5]'
                        }`}
                      >
                        {s.toFixed(1)}
                      </td>
                    )
                  })}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">
                    3D Open-World FPS ({rtOn ? 'RT On' : 'RT Off'} ·{' '}
                    {upscaled ? 'FG' : 'Native'})
                  </td>
                  {selectedBuilds.map((b) => {
                    const eff = getEffectiveTelemetry(b, rtOn, upscaled)
                    const isBest = eff.avgFps === best3dAvg && eff.avgFps > 0
                    return (
                      <td key={b.id} className="px-4 py-3 font-telemetry">
                        <span
                          className={`text-sm font-bold ${
                            isBest ? 'text-[#00F0FF]' : 'text-[#E8EDF5]'
                          }`}
                        >
                          {eff.avgFps} FPS
                        </span>
                        <span className="ml-1.5 text-[11px] text-[#7D89A1]">
                          (1%: {eff.low1Pct})
                        </span>
                      </td>
                    )
                  })}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">2D Menu FPS</td>
                  {selectedBuilds.map((b) => (
                    <td key={b.id} className="px-4 py-3 font-telemetry text-[#94A0B8]">
                      {b.telemetry.menu2d.avgFps} FPS
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">VRAM Footprint</td>
                  {selectedBuilds.map((b) => {
                    const eff = getEffectiveTelemetry(b, rtOn, upscaled)
                    const isBest = eff.vramGb > 0 && eff.vramGb === lowestVram
                    return (
                      <td
                        key={b.id}
                        className={`px-4 py-3 font-telemetry font-semibold ${
                          isBest ? 'text-[#34D399]' : 'text-[#E8EDF5]'
                        }`}
                      >
                        {eff.vramGb > 0 ? `${eff.vramGb.toFixed(1)} GB` : '—'}
                      </td>
                    )
                  })}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">Lighting Accuracy</td>
                  {selectedBuilds.map((b) => (
                    <td key={b.id} className="px-4 py-3 text-[#D5DFEF]">
                      {b.lightingAccuracy}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">Save Support</td>
                  {selectedBuilds.map((b) => (
                    <td key={b.id} className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-telemetry text-[11px] ${
                          b.saveSupport === 'Full Local Saves'
                            ? 'bg-[#10B981]/14 text-[#34D399]'
                            : b.saveSupport === 'Quicksave Only'
                              ? 'bg-[#F59E0B]/14 text-[#FBBF24]'
                              : 'bg-white/[0.06] text-[#8B97AF]'
                        }`}
                      >
                        {b.saveSupport}
                      </span>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">
                    Linux (Proton/VKD3D)
                  </td>
                  {selectedBuilds.map((b) => (
                    <td key={b.id} className="px-4 py-3 text-[#C4CFE2]">
                      {b.hardware.includes('Linux') ? (
                        <span className="font-telemetry font-semibold text-[#34D399]">
                          Supported
                        </span>
                      ) : (
                        <span className="font-telemetry text-[#7D89A1]">Windows Only</span>
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">
                    Median Crash-Free Session
                  </td>
                  {selectedBuilds.map((b) => (
                    <td
                      key={b.id}
                      className={`px-4 py-3 font-telemetry font-semibold ${
                        b.medianCrashFreeMins === bestStability && bestStability > 0
                          ? 'text-[#00F0FF]'
                          : 'text-[#E8EDF5]'
                      }`}
                    >
                      {b.medianCrashFreeMins > 0 ? `${b.medianCrashFreeMins} min` : '—'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="px-4 py-3 font-medium text-[#94A0B8]">
                    Shaders Translated
                  </td>
                  {selectedBuilds.map((b) => {
                    const pct = ((b.shadersTranslated / b.shadersTotal) * 100).toFixed(1)
                    return (
                      <td key={b.id} className="px-4 py-3 font-telemetry text-[#D5DFEF]">
                        {pct}%{' '}
                        <span className="text-[10px] text-[#7D89A1]">
                          ({b.shadersTranslated.toLocaleString()})
                        </span>
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
    </section>
  )
}
