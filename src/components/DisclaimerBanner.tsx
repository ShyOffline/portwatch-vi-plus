import { useState } from 'react'
import { ChevronDown, ChevronUp, Info, ShieldAlert } from 'lucide-react'

export function DisclaimerBanner() {
  const [showSafetyGuide, setShowSafetyGuide] = useState(false)

  return (
    <section
      aria-label="Informational disclaimer and malware advisory"
      className="rounded-xl border border-white/[0.08] bg-[#10131C]/95 px-4 py-3"
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#94A0B8]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF]" />
          <p>
            <span className="font-semibold text-[#E8EDF5]">Telemetry Only:</span>{' '}
            PortWatch VI+ is an informational benchmark tracker. No copyrighted
            game assets, leaked console executables, or encryption keys are
            hosted or linked.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          <div className="flex items-center gap-2 rounded-lg border border-[#FF2A85]/25 bg-[#FF2A85]/10 px-2.5 py-1.5 text-xs text-[#FF8CB9]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#FF2A85]" />
            <span>
              <strong className="font-semibold text-[#FFD0E3]">Malware Warning:</strong>{' '}
              Fake &ldquo;60 FPS repack&rdquo; installers are active infostealer scams.
            </span>
          </div>
          <button
            id="toggle-safety-checklist-btn"
            type="button"
            onClick={() => setShowSafetyGuide((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-[#C3CFE2] transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <span>Safety Guide</span>
            {showSafetyGuide ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {showSafetyGuide && (
        <div className="animate-drawer mt-3 grid grid-cols-1 gap-2.5 border-t border-white/[0.06] pt-3 text-xs text-[#94A0B8] md:grid-cols-3">
          <div className="rounded-lg bg-[#0B0D14] p-3">
            <p className="font-semibold text-[#E8EDF5]">1. Audit Public Source Only</p>
            <p className="mt-1">
              Legitimate clean-room compatibility layers publish buildable source
              code with reproducible hashes—never bundled with game files.
            </p>
          </div>
          <div className="rounded-lg bg-[#0B0D14] p-3">
            <p className="font-semibold text-[#E8EDF5]">2. Reject &ldquo;Pre-Cracked Repacks&rdquo;</p>
            <p className="mt-1">
              No unofficial build runs retail GTA VI at locked 60 FPS native on
              midrange GPUs. Closed-source &ldquo;setup.exe&rdquo; links carry high
              ransomware and credential-stealer risk.
            </p>
          </div>
          <div className="rounded-lg bg-[#0B0D14] p-3">
            <p className="font-semibold text-[#E8EDF5]">3. Separate 2D vs. 3D Footage</p>
            <p className="mt-1">
              Scam clips routinely loop 60 FPS 2D menu screens or console capture
              feeds. Always verify independent 3D open-world frame-time telemetry.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
