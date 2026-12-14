import { useEffect, useState } from 'react'
import { CheckCircle2, FlaskConical, X } from 'lucide-react'
import { GPU_PROFILES } from '../data/builds'
import type { BenchmarkSubmission, PortBuild } from '../types/telemetry'

interface SubmitModalProps {
  isOpen: boolean
  builds: PortBuild[]
  initialBuildId?: string | null
  onClose: () => void
  onSubmit: (submission: BenchmarkSubmission) => void
}

export function SubmitModal({
  isOpen,
  builds,
  initialBuildId,
  onClose,
  onSubmit,
}: SubmitModalProps) {
  const activeBuilds = builds.filter((b) => b.tier !== 'dmca')
  const [buildId, setBuildId] = useState(
    initialBuildId && activeBuilds.some((b) => b.id === initialBuildId)
      ? initialBuildId
      : activeBuilds[0]?.id ?? '',
  )
  const [gpuName, setGpuName] = useState(GPU_PROFILES[5].name)
  const [os, setOs] = useState<BenchmarkSubmission['os']>('Windows 11')
  const [rtEnabled, setRtEnabled] = useState(false)
  const [upscaled, setUpscaled] = useState(false)
  const [fps3dAvg, setFps3dAvg] = useState('38')
  const [fps3dLow, setFps3dLow] = useState('25')
  const [vramGb, setVramGb] = useState('11.2')
  const [crashFreeMins, setCrashFreeMins] = useState('45')
  const [notes, setNotes] = useState('')
  const [milestones, setMilestones] = useState({
    bootsToTitle: true,
    menuInputStable: true,
    world3dLoads: true,
    characterControl: true,
    audioSynced: true,
    saveLoadVerified: false,
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const toggleMilestone = (key: keyof typeof milestones) => {
    setMilestones((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const avg = Number(fps3dAvg)
    const low = Number(fps3dLow)
    const vram = Number(vramGb)
    const mins = Number(crashFreeMins)

    if (!buildId) {
      setError('Select a target build.')
      return
    }
    if (Number.isNaN(avg) || avg < 0 || avg > 240) {
      setError('3D Avg FPS must be between 0 and 240.')
      return
    }
    if (Number.isNaN(low) || low < 0 || low > avg) {
      setError('3D 1% Low FPS must be between 0 and your 3D Avg FPS.')
      return
    }
    if (Number.isNaN(vram) || vram < 1 || vram > 48) {
      setError('VRAM usage must be between 1.0 and 48.0 GB.')
      return
    }
    if (Number.isNaN(mins) || mins < 0 || mins > 600) {
      setError('Crash-free session duration must be between 0 and 600 minutes.')
      return
    }

    setError(null)
    onSubmit({
      buildId,
      gpuName,
      os,
      rtEnabled,
      upscaled,
      fps3dAvg: Math.round(avg),
      fps3dLow: Math.round(low),
      vramGb: Math.round(vram * 10) / 10,
      crashFreeMins: Math.round(mins),
      milestones,
      notes: notes.trim(),
    })
    setNotes('')
    onClose()
  }

  const milestoneList: { key: keyof typeof milestones; label: string }[] = [
    { key: 'bootsToTitle', label: 'Boots to Title' },
    { key: 'menuInputStable', label: 'Menu Input Stable' },
    { key: 'world3dLoads', label: '3D Open World Loads' },
    { key: 'characterControl', label: 'Character Control Active' },
    { key: 'audioSynced', label: 'Audio Synced' },
    { key: 'saveLoadVerified', label: 'Save / Load Verified' },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="telemetry-card animate-drawer max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00F0FF]/30 bg-[#00F0FF]/12">
              <FlaskConical className="h-4 w-4 text-[#00F0FF]" />
            </div>
            <div>
              <h2
                id="submit-modal-title"
                className="font-display text-lg font-bold text-[#F1F5FB]"
              >
                Submit Community Lab Report
              </h2>
              <p className="text-xs text-[#8B97AF]">
                Logs a 3D in-game telemetry sample and updates live build metrics locally.
              </p>
            </div>
          </div>
          <button
            id="close-submit-modal-btn"
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7D89A1] hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg border border-[#FF2A85]/40 bg-[#FF2A85]/12 px-3 py-2 text-xs text-[#FF8CB9]">
              {error}
            </div>
          )}

          {/* Build + GPU */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="report-build-select"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                Target Build
              </label>
              <select
                id="report-build-select"
                value={buildId}
                onChange={(e) => setBuildId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              >
                {activeBuilds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.version})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="report-gpu-select"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                Test GPU / APU
              </label>
              <select
                id="report-gpu-select"
                value={gpuName}
                onChange={(e) => setGpuName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              >
                {GPU_PROFILES.map((g) => (
                  <option key={g.id} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* OS + RT/Upscale */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="report-os-select"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                OS Environment
              </label>
              <select
                id="report-os-select"
                value={os}
                onChange={(e) => setOs(e.target.value as BenchmarkSubmission['os'])}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              >
                <option value="Windows 11">Windows 11</option>
                <option value="Linux (Proton/VKD3D)">Linux (Proton/VKD3D)</option>
                <option value="SteamOS / Handheld">SteamOS / Handheld</option>
              </select>
            </div>

            <div>
              <span className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]">
                Ray Tracing
              </span>
              <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0E15] p-1">
                <button
                  type="button"
                  onClick={() => setRtEnabled(false)}
                  className={`rounded py-1 font-telemetry text-xs ${
                    !rtEnabled ? 'bg-[#192030] text-[#00F0FF]' : 'text-[#7D89A1]'
                  }`}
                >
                  RT Off
                </button>
                <button
                  type="button"
                  onClick={() => setRtEnabled(true)}
                  className={`rounded py-1 font-telemetry text-xs ${
                    rtEnabled ? 'bg-[#FF2A85]/20 text-[#FF7AB4]' : 'text-[#7D89A1]'
                  }`}
                >
                  RT On
                </button>
              </div>
            </div>

            <div>
              <span className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]">
                Render Mode
              </span>
              <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0E15] p-1">
                <button
                  type="button"
                  onClick={() => setUpscaled(false)}
                  className={`rounded py-1 font-telemetry text-xs ${
                    !upscaled ? 'bg-[#192030] text-[#00F0FF]' : 'text-[#7D89A1]'
                  }`}
                >
                  Native
                </button>
                <button
                  type="button"
                  onClick={() => setUpscaled(true)}
                  className={`rounded py-1 font-telemetry text-xs ${
                    upscaled ? 'bg-[#00F0FF]/18 text-[#00F0FF]' : 'text-[#7D89A1]'
                  }`}
                >
                  FG / Up
                </button>
              </div>
            </div>
          </div>

          {/* Numeric Telemetry Inputs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label
                htmlFor="report-fps-avg"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                3D Avg FPS
              </label>
              <input
                id="report-fps-avg"
                type="number"
                min={0}
                max={240}
                required
                value={fps3dAvg}
                onChange={(e) => setFps3dAvg(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-telemetry text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-fps-low"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                3D 1% Low
              </label>
              <input
                id="report-fps-low"
                type="number"
                min={0}
                max={240}
                required
                value={fps3dLow}
                onChange={(e) => setFps3dLow(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-telemetry text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-vram"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                VRAM (GB)
              </label>
              <input
                id="report-vram"
                type="number"
                step="0.1"
                min={1}
                max={48}
                required
                value={vramGb}
                onChange={(e) => setVramGb(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-telemetry text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-crash-mins"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
              >
                Crash-Free (m)
              </label>
              <input
                id="report-crash-mins"
                type="number"
                min={0}
                max={600}
                required
                value={crashFreeMins}
                onChange={(e) => setCrashFreeMins(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-telemetry text-xs text-[#F1F5FB] focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>
          </div>

          {/* Milestone Checkboxes */}
          <div>
            <span className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]">
              Verified Session Milestones
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {milestoneList.map((m) => {
                const checked = milestones[m.key]
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => toggleMilestone(m.key)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                      checked
                        ? 'border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#E8EDF5]'
                        : 'border-white/[0.08] bg-[#0B0E15] text-[#7D89A1]'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        checked ? 'text-[#00F0FF]' : 'text-[#4B556B]'
                      }`}
                    />
                    <span className="leading-tight">{m.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="report-notes"
              className="block font-telemetry text-[11px] uppercase tracking-wider text-[#8B97AF]"
            >
              Driver / Anomaly Notes (Optional)
            </label>
            <textarea
              id="report-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Mesa 26.3.1, zero shader stutters after 10m cache warm-up..."
              className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 text-xs text-[#F1F5FB] placeholder-[#5F6B82] focus:border-[#00F0FF]/60 focus:outline-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.1] bg-[#141824] px-4 py-2 text-xs font-semibold text-[#C4CFE2] hover:bg-[#1B2030]"
            >
              Cancel
            </button>
            <button
              id="submit-lab-report-confirm-btn"
              type="submit"
              className="rounded-lg bg-[#00F0FF] px-4 py-2 text-xs font-semibold text-[#0A0B0F] transition-colors hover:bg-[#3AF4FF]"
            >
              Record Benchmark Sample
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
