import { useState } from 'react'
import { ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react'

export function DisclaimerBanner() {
  const [open, setOpen] = useState(false)

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#18182d]/70 px-4 py-2.5 text-xs text-[#A6A5BD]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <strong className="font-semibold text-[#FFF9CB]">Unofficial Telemetry</strong>{' '}
            — no game files, leaked executables, or keys hosted.
          </span>
          <span className="hidden text-white/20 sm:inline">•</span>
          <span className="inline-flex items-center gap-1.5 text-[#FFB2C6]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#F4717C]" />
            <span>Beware fake &ldquo;60 FPS repack&rdquo; malware scams.</span>
          </span>
        </div>

        <button
          id="toggle-safety-checklist-btn"
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="inline-flex items-center gap-1 font-semibold text-[#D9D1F6] transition-colors hover:text-[#FFF9CB]"
        >
          <span>Safety guide</span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {open && (
        <div className="animate-drawer mt-3 grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-3 text-xs text-[#B8B6CE] sm:grid-cols-3">
          <div>
            <p className="font-semibold text-[#FFF9CB]">1. Public source only</p>
            <p className="mt-0.5 leading-relaxed">
              Legitimate clean-room compatibility layers publish source code on
              GitHub/Git and never bundle copyrighted game assets.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#FFF9CB]">2. Never run repack installers</p>
            <p className="mt-0.5 leading-relaxed">
              Closed-source &ldquo;GTA VI 60 FPS setup.exe&rdquo; links and ClickFix
              lures are active infostealer campaigns.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#FFF9CB]">3. Verify 3D vs. 2D claims</p>
            <p className="mt-0.5 leading-relaxed">
              Always check independent PortWatch Lab tester counts and real 3D
              open-world frame-rate reports rather than menu footage.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
