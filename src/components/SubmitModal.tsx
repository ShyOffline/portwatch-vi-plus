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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a10]/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="rs-card-indigo animate-drawer max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#FFB2C6]/35 bg-[#FFB2C6]/14">
              <FlaskConical className="h-4 w-4 text-[#FFB2C6]" />
            </div>
            <div>
              <h2
                id="submit-modal-title"
                className="font-artdeco text-2xl font-extrabold text-[#FFF9CB]"
              >
                Submit Community Lab Report
              </h2>
              <p className="text-xs text-[#A6A5BD]">
                Logs a 3D in-game telemetry sample and updates live build metrics locally.
              </p>
            </div>
          </div>
          <button
            id="close-submit-modal-btn"
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#A6A5BD] transition-colors hover:bg-white/[0.08] hover:text-[#FFF9CB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-2xl border border-[#F4717C]/45 bg-[#321532]/85 px-3.5 py-2.5 text-xs text-[#FFB2C6]">
              {error}
            </div>
          )}

          {/* Build + GPU */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="report-build-select"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
              >
                Target Build
              </label>
              <select
                id="report-build-select"
                value={buildId}
                onChange={(e) => setBuildId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 text-xs text-[#F5F5F7] focus:border-[#FFB2C6]/70 focus:outline-none"
              >
                {activeBuilds.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#111117] text-[#F5F5F7]">
                    {b.name} ({b.version})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="report-gpu-select"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
              >
                Test GPU / APU
              </label>
              <select
                id="report-gpu-select"
                value={gpuName}
                onChange={(e) => setGpuName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 text-xs text-[#F5F5F7] focus:border-[#FFB2C6]/70 focus:outline-none"
              >
                {GPU_PROFILES.map((g) => (
                  <option key={g.id} value={g.name} className="bg-[#111117] text-[#F5F5F7]">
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
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
              >
                OS Environment
              </label>
              <select
                id="report-os-select"
                value={os}
                onChange={(e) => setOs(e.target.value as BenchmarkSubmission['os'])}
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 text-xs text-[#F5F5F7] focus:border-[#FFB2C6]/70 focus:outline-none"
              >
                <option value="Windows 11" className="bg-[#111117]">Windows 11</option>
                <option value="Linux (Proton/VKD3D)" className="bg-[#111117]">Linux (Proton/VKD3D)</option>
                <option value="SteamOS / Handheld" className="bg-[#111117]">SteamOS / Handheld</option>
              </select>
            </div>

            <div>
              <span className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]">
                Ray Tracing
              </span>
              <div className="mt-1 grid grid-cols-2 gap-1 rounded-full border border-white/[0.1] bg-[#0c0d1b] p-1">
                <button
                  type="button"
                  onClick={() => setRtEnabled(false)}
                  className={`rounded-full py-1 font-telemetry text-xs font-semibold transition-colors ${
                    !rtEnabled ? 'bg-[#FFB2C6] text-[#111117]' : 'text-[#A6A5BD]'
                  }`}
                >
                  RT Off
                </button>
                <button
                  type="button"
                  onClick={() => setRtEnabled(true)}
                  className={`rounded-full py-1 font-telemetry text-xs font-semibold transition-colors ${
                    rtEnabled ? 'bg-[#FFC596] text-[#111117]' : 'text-[#A6A5BD]'
                  }`}
                >
                  RT On
                </button>
              </div>
            </div>

            <div>
              <span className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]">
                Render Mode
              </span>
              <div className="mt-1 grid grid-cols-2 gap-1 rounded-full border border-white/[0.1] bg-[#0c0d1b] p-1">
                <button
                  type="button"
                  onClick={() => setUpscaled(false)}
                  className={`rounded-full py-1 font-telemetry text-xs font-semibold transition-colors ${
                    !upscaled ? 'bg-[#FFF9CB] text-[#111117]' : 'text-[#A6A5BD]'
                  }`}
                >
                  Native
                </button>
                <button
                  type="button"
                  onClick={() => setUpscaled(true)}
                  className={`rounded-full py-1 font-telemetry text-xs font-semibold transition-colors ${
                    upscaled ? 'bg-[#EEFF99] text-[#111117]' : 'text-[#A6A5BD]'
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
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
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
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 font-telemetry text-xs text-[#FFF9CB] focus:border-[#FFB2C6]/70 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-fps-low"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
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
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 font-telemetry text-xs text-[#FFB2C6] focus:border-[#FFB2C6]/70 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-vram"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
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
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 font-telemetry text-xs text-[#F5F5F7] focus:border-[#FFB2C6]/70 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="report-crash-mins"
                className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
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
                className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 font-telemetry text-xs text-[#F5F5F7] focus:border-[#FFB2C6]/70 focus:outline-none"
              />
            </div>
          </div>

          {/* Milestone Checkboxes */}
          <div>
            <span className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]">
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
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                      checked
                        ? 'border-[#FFB2C6]/45 bg-[#FFB2C6]/12 text-[#FFF9CB]'
                        : 'border-white/[0.09] bg-[#0c0d1b] text-[#8A89A6]'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        checked ? 'text-[#FFB2C6]' : 'text-[#4f4d6d]'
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
              className="block font-telemetry text-[11px] uppercase tracking-wider text-[#A6A5BD]"
            >
              Driver / Anomaly Notes (Optional)
            </label>
            <textarea
              id="report-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Mesa 26.3.1, zero shader stutters after 10m cache warm-up..."
              className="mt-1 w-full rounded-xl border border-white/[0.12] bg-[#0c0d1b] px-3 py-2 text-xs text-[#F5F5F7] placeholder-[#6f6d8c] focus:border-[#FFB2C6]/70 focus:outline-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rs-pill-outline px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              id="submit-lab-report-confirm-btn"
              type="submit"
              className="rs-pill-pink px-5 py-2 text-xs font-bold"
            >
              Record Benchmark Sample
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
