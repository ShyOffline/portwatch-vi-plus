import { Calendar, ExternalLink, Radar, ShieldCheck } from 'lucide-react'
import type { OfficialRadarItem } from '../types/telemetry'

interface OfficialRadarProps {
  items: OfficialRadarItem[]
}

const CONFIDENCE_STYLES: Record<OfficialRadarItem['confidence'], string> = {
  'Confirmed Filing': 'border-[#10B981]/35 bg-[#10B981]/12 text-[#34D399]',
  News: 'border-[#00F0FF]/30 bg-[#00F0FF]/12 text-[#00F0FF]',
  'Industry Report': 'border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[#FBBF24]',
  Security: 'border-[#FF2A85]/35 bg-[#FF2A85]/12 text-[#FF7AB4]',
}

export function OfficialRadar({ items }: OfficialRadarProps) {
  return (
    <aside
      aria-label="Official Rockstar PC Port Radar and Live News"
      className="telemetry-card rounded-2xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3.5">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[#00F0FF]" />
          <h2 className="font-display text-sm font-bold tracking-tight text-[#F1F5FB]">
            Official PC Radar &amp; News
          </h2>
        </div>
        <span className="rounded border border-white/[0.09] bg-[#0E1119] px-1.5 py-0.5 font-telemetry text-[10px] text-[#8B97AF]">
          LIVE FEED
        </span>
      </div>

      {/* Status Box */}
      <div className="telemetry-panel-inset mt-3.5 rounded-xl p-3.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-telemetry uppercase tracking-wider text-[#7D89A1]">
            Official PC Status
          </span>
          <span className="font-telemetry font-semibold text-[#FBBF24]">
            UNANNOUNCED
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#D5DFEF]">
          <Calendar className="h-3.5 w-3.5 text-[#00F0FF]" />
          <span>
            Console Launch:{' '}
            <strong className="font-telemetry text-[#F1F5FB]">Nov 19, 2026</strong>
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#7D89A1]">
          Live Take-Two filings and PC headlines tracked strictly separately from
          unofficial community ports.
        </p>
      </div>

      {/* Live Clue / Headline Feed */}
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-white/[0.06] bg-[#0D1018] p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span
                className={`rounded border px-1.5 py-0.5 font-telemetry text-[10px] font-semibold ${
                  CONFIDENCE_STYLES[item.confidence]
                }`}
              >
                {item.confidence}
              </span>
              <span className="font-telemetry text-[10px] text-[#6B778F]">
                {item.date}
              </span>
            </div>
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-2 flex items-start justify-between gap-1.5 text-xs font-semibold leading-snug text-[#E8EDF5] hover:text-[#00F0FF]"
              >
                <span>{item.headline}</span>
                <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[#6B778F] group-hover:text-[#00F0FF]" />
              </a>
            ) : (
              <h3 className="mt-2 text-xs font-semibold leading-snug text-[#E8EDF5]">
                {item.headline}
              </h3>
            )}
            <p className="mt-1 text-[11px] leading-relaxed text-[#8B97AF]">
              {item.detail}
            </p>
            <p className="mt-1.5 font-telemetry text-[10px] text-[#5F6B82]">
              Source: {item.source}
            </p>
          </div>
        ))}
      </div>

      {/* Verification Note */}
      <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/[0.06] bg-[#0A0C12] p-2.5 text-[11px] text-[#7D89A1]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
        <p>
          Data synced live from{' '}
          <a
            href="https://github.com/4lwayz/portwatch-vi"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#00F0FF] hover:underline"
          >
            4lwayz/portwatch-vi
          </a>{' '}
          and the GitHub REST API.
        </p>
      </div>
    </aside>
  )
}
