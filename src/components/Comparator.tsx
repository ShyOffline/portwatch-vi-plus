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
  getBuildPlayabilityScore,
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

const SLOT_COLORS = ['#FFB2C6', '#FFDF80', '#89F5E3']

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
    ...selectedBuilds.map((b) => getBuildPlayabilityScore(b, rtOn)),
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
    <section aria-label="Side-by-Side Build Comparator" className="space-y-6">
      {/* Header + Slot Pickers */}
      <div className="rs-card-indigo rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-telemetry text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B1A1E8]">
              Head-to-Head Matrix
            </p>
            <h2 className="mt-1 font-artdeco text-3xl font-extrabold text-[#FFF9CB] sm:text-4xl">
              Side-by-Side Build Comparator
            </h2>
            <p className="mt-1.5 text-xs text-[#A6A5BD]">
              Compare 2 or 3 tracked projects across sub-metrics, 3D FPS, VRAM,
              lighting fidelity, Linux support, and verification tier.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-white/[0.1] bg-[#0c0d1b] p-1">
              <button
                type="button"
                onClick={() => onToggleRt(false)}
                className={`rounded-full px-3 py-1 font-telemetry text-xs font-semibold transition-colors ${
                  !rtOn ? 'bg-[#FFB2C6] text-[#111117]' : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                }`}
              >
                RT Off
              </button>
              <button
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
                type="button"
                onClick={() => onToggleUpscaled(false)}
                className={`rounded-full px-3 py-1 font-telemetry text-xs font-semibold transition-colors ${
                  !upscaled ? 'bg-[#FFF9CB] text-[#111117]' : 'text-[#A6A5BD] hover:text-[#FFF9CB]'
                }`}
              >
                Native
              </button>
              <button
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

        {/* 2–3 Slot Selectors */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {selectedBuilds.map((build, idx) => (
            <div
              key={`${build.id}-${idx}`}
              className="telemetry-panel-inset flex items-center gap-2.5 rounded-2xl p-3"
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
                className="w-full min-w-0 bg-transparent text-xs font-semibold text-[#FFF9CB] focus:outline-none"
              >
                {builds.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                    disabled={
                      option.id !== build.id && compareIds.includes(option.id)
                    }
                    className="bg-[#111117] text-[#F5F5F7]"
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
                  className="rounded-full p-1 text-[#A6A5BD] hover:bg-white/[0.08] hover:text-[#FFF9CB]"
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
              className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/[0.18] bg-[#0c0d1b] p-3 text-xs font-semibold text-[#A6A5BD] transition-colors hover:border-[#FFB2C6]/55 hover:text-[#FFF9CB]"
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
        <div className="rs-card-indigo rounded-[24px] p-5 sm:p-6 lg:col-span-7">
          <h3 className="font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
            5-Axis Sub-Metric Telemetry Profile
          </h3>
          <p className="mt-0.5 text-xs text-[#A6A5BD]">
            Visual overlap across Boot/UI, 3D Render, 3D FPS, Audio/Input, and Stability
          </p>
          <div className="mt-2 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="68%">
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis
                  dataKey="metric"
                  tick={{ fill: '#E4E2F0', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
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
                <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono' }} />
                {selectedBuilds.map((b, idx) => (
                  <Radar
                    key={b.id}
                    name={b.name}
                    dataKey={b.name}
                    stroke={SLOT_COLORS[idx]}
                    fill={SLOT_COLORS[idx]}
                    fillOpacity={0.16}
                    strokeWidth={2}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Winners Quick Summary */}
        <div className="rs-card-plum flex flex-col justify-between rounded-[24px] p-5 sm:p-6 lg:col-span-5">
          <div>
            <h3 className="font-artdeco text-2xl font-extrabold text-[#FFF9CB]">
              Head-to-Head Category Leaders
            </h3>
            <p className="mt-0.5 text-xs text-[#C7BED4]">
              Highlights top performer among your {selectedBuilds.length} selected builds
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                {
                  label: 'Highest Overall Score',
                  winner: selectedBuilds.find(
                    (b) => getBuildPlayabilityScore(b, rtOn) === bestScore,
                  ),
                  value: `${bestScore.toFixed(1)} / 100`,
                  accent: 'text-[#FFF9CB]',
                },
                {
                  label: `Fastest 3D FPS (${rtOn ? 'RT On' : 'RT Off'})`,
                  winner: selectedBuilds.find(
                    (b) => getEffectiveTelemetry(b, rtOn, upscaled).avgFps === best3dAvg,
                  ),
                  value: `${best3dAvg} FPS`,
                  accent: 'text-[#FFB2C6]',
                },
                {
                  label: 'Lowest VRAM Footprint',
                  winner: selectedBuilds.find(
                    (b) => getEffectiveTelemetry(b, rtOn, upscaled).vramGb === lowestVram,
                  ),
                  value: Number.isFinite(lowestVram) ? `${lowestVram.toFixed(1)} GB` : '—',
                  accent: 'text-[#99FFAA]',
                },
                {
                  label: 'Longest Session Stability',
                  winner: selectedBuilds.find(
                    (b) => b.medianCrashFreeMins === bestStability,
                  ),
                  value: bestStability > 0 ? `${bestStability} min` : '—',
                  accent: 'text-[#FFC596]',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="telemetry-panel-inset flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#9A96B0]">{item.label}</p>
                    <p className="truncate font-artdeco text-base font-bold text-[#FFF9CB]">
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
          <p className="mt-3 font-telemetry text-[10px] text-[#9A96B0]">
            All telemetry updates live with RT On/Off and Native/Upscaled toggles above.
          </p>
        </div>
      </div>

      {/* Full-Width Comparison Matrix Table */}
      <div className="rs-card-indigo overflow-hidden rounded-[24px]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#18182d]/85">
                <th className="px-5 py-3.5 font-telemetry text-[10px] uppercase tracking-wider text-[#A6A5BD]">
                  Telemetry Metric
                </th>
                {selectedBuilds.map((b, idx) => (
                  <th key={b.id} className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: SLOT_COLORS[idx] }}
                      />
                      <span className="font-artdeco text-lg font-extrabold text-[#FFF9CB]">
                        {b.name}
                      </span>
                    </div>
                    <span className="font-telemetry text-[10px] text-[#A6A5BD]">
                      {b.version}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">Verification Tier</td>
                {selectedBuilds.map((b) => (
                  <td key={b.id} className="px-4 py-3 font-telemetry">
                    {b.tier === 'verified' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEFF99]/16 px-2.5 py-0.5 text-[11px] font-semibold text-[#EEFF99]">
                        <CheckCircle2 className="h-3 w-3" />
                        Lab Verified ({b.testersCount})
                      </span>
                    ) : b.tier === 'unverified' ? (
                      <span className="rounded-full bg-[#FFDF80]/16 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFDF80]">
                        Quarantined ({b.testersCount})
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#F4717C]/18 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFB2C6]">
                        DMCA Tombstone
                      </span>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">
                  Playability Score (0–100)
                </td>
                {selectedBuilds.map((b) => {
                  const s = getBuildPlayabilityScore(b, rtOn)
                  const isBest = s === bestScore
                  return (
                    <td
                      key={b.id}
                      className={`px-4 py-3 font-telemetry text-sm font-bold ${
                        isBest ? 'text-[#FFF9CB]' : 'text-[#E4E2F0]'
                      }`}
                    >
                      {s.toFixed(1)}
                    </td>
                  )
                })}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">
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
                          isBest ? 'text-[#FFB2C6]' : 'text-[#F5F5F7]'
                        }`}
                      >
                        {eff.avgFps} FPS
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#8A89A6]">
                        (1%: {eff.low1Pct})
                      </span>
                    </td>
                  )
                })}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">2D Menu FPS</td>
                {selectedBuilds.map((b) => (
                  <td key={b.id} className="px-4 py-3 font-telemetry text-[#A6A5BD]">
                    {b.telemetry.menu2d.avgFps} FPS
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">VRAM Footprint</td>
                {selectedBuilds.map((b) => {
                  const eff = getEffectiveTelemetry(b, rtOn, upscaled)
                  const isBest = eff.vramGb > 0 && eff.vramGb === lowestVram
                  return (
                    <td
                      key={b.id}
                      className={`px-4 py-3 font-telemetry font-semibold ${
                        isBest ? 'text-[#99FFAA]' : 'text-[#F5F5F7]'
                      }`}
                    >
                      {eff.vramGb > 0 ? `${eff.vramGb.toFixed(1)} GB` : '—'}
                    </td>
                  )
                })}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">Lighting Accuracy</td>
                {selectedBuilds.map((b) => (
                  <td key={b.id} className="px-4 py-3 text-[#E4E2F0]">
                    {b.lightingAccuracy}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">Save Support</td>
                {selectedBuilds.map((b) => (
                  <td key={b.id} className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-telemetry text-[11px] ${
                        b.saveSupport === 'Full Local Saves'
                          ? 'bg-[#99FFAA]/15 text-[#99FFAA]'
                          : b.saveSupport === 'Quicksave / Partial'
                            ? 'bg-[#FFC596]/16 text-[#FFC596]'
                            : 'bg-white/[0.07] text-[#A6A5BD]'
                      }`}
                    >
                      {b.saveSupport}
                    </span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">
                  Linux (Proton/VKD3D)
                </td>
                {selectedBuilds.map((b) => (
                  <td key={b.id} className="px-4 py-3 text-[#E4E2F0]">
                    {b.hardware.includes('Linux') ? (
                      <span className="font-telemetry font-semibold text-[#99FFAA]">
                        Supported
                      </span>
                    ) : (
                      <span className="font-telemetry text-[#8A89A6]">Windows Only</span>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">
                  Median Crash-Free Session
                </td>
                {selectedBuilds.map((b) => (
                  <td
                    key={b.id}
                    className={`px-4 py-3 font-telemetry font-semibold ${
                      b.medianCrashFreeMins === bestStability && bestStability > 0
                        ? 'text-[#FFC596]'
                        : 'text-[#F5F5F7]'
                    }`}
                  >
                    {b.medianCrashFreeMins > 0 ? `${b.medianCrashFreeMins} min` : '—'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-5 py-3 font-medium text-[#A6A5BD]">
                  Shaders Translated
                </td>
                {selectedBuilds.map((b) => {
                  const pct = ((b.shadersTranslated / b.shadersTotal) * 100).toFixed(1)
                  return (
                    <td key={b.id} className="px-4 py-3 font-telemetry text-[#E4E2F0]">
                      {pct}%{' '}
                      <span className="text-[10px] text-[#8A89A6]">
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
