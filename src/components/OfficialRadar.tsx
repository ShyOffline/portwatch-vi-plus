import { Calendar, ExternalLink, Radar, ShieldCheck } from 'lucide-react'
import type { OfficialRadarItem } from '../types/telemetry'

interface OfficialRadarProps {
  items: OfficialRadarItem[]
}

const CONFIDENCE_STYLES: Record<OfficialRadarItem['confidence'], string> = {
  'Confirmed Filing': 'border-[#99FFAA]/35 bg-[#99FFAA]/12 text-[#99FFAA]',
  News: 'border-[#FFB2C6]/35 bg-[#FFB2C6]/12 text-[#FFB2C6]',
  'Industry Report': 'border-[#FFC596]/35 bg-[#FFC596]/12 text-[#FFC596]',
  Security: 'border-[#F4717C]/35 bg-[#F4717C]/15 text-[#FFB2C6]',
}

export function OfficialRadar({ items }: OfficialRadarProps) {
  return (
    <aside
      aria-label="Official Rockstar PC Port Radar and Live News"
      className="rs-card-cobalt rounded-[24px] p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
        <div className="flex items-center gap-2">
          <Radar className="h-4 w-4 text-[#FFB2C6]" />
          <h2 className="font-artdeco text-xl font-extrabold text-[#FFF9CB]">
            Official PC Radar &amp; News
          </h2>
        </div>
        <span className="rounded-full border border-[#89F5E3]/25 bg-[#0c0d1b] px-2.5 py-0.5 font-telemetry text-[10px] font-semibold text-[#89F5E3]">
          LIVE FEED
        </span>
      </div>

      {/* Status Box */}
      <div className="telemetry-panel-inset mt-3.5 rounded-2xl p-3.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-telemetry uppercase tracking-wider text-[#9A96B0]">
            Official PC Status
          </span>
          <span className="font-telemetry font-semibold text-[#FFDF80]">
            UNANNOUNCED
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[#E4E2F0]">
          <Calendar className="h-3.5 w-3.5 text-[#FFC596]" />
          <span>
            Console Launch:{' '}
            <strong className="font-telemetry text-[#FFF9CB]">Nov 19, 2026</strong>
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#A6A5BD]">
          Live Take-Two filings and PC headlines tracked strictly separately from
          unofficial community ports.
        </p>
      </div>

      {/* Live Clue / Headline Feed */}
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-white/[0.07] bg-[#0c0d1b]/85 p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span
                className={`rounded-full border px-2 py-0.5 font-telemetry text-[10px] font-semibold ${
                  CONFIDENCE_STYLES[item.confidence]
                }`}
              >
                {item.confidence}
              </span>
              <span className="font-telemetry text-[10px] text-[#8A89A6]">
                {item.date}
              </span>
            </div>
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-2 flex items-start justify-between gap-1.5 text-xs font-semibold leading-snug text-[#F5F5F7] transition-colors hover:text-[#FFF9CB]"
              >
                <span>{item.headline}</span>
                <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[#8A89A6] group-hover:text-[#FFB2C6]" />
              </a>
            ) : (
              <h3 className="mt-2 text-xs font-semibold leading-snug text-[#F5F5F7]">
                {item.headline}
              </h3>
            )}
            <p className="mt-1 text-[11px] leading-relaxed text-[#A6A5BD]">
              {item.detail}
            </p>
            <p className="mt-1.5 font-telemetry text-[10px] text-[#7A7996]">
              Source: {item.source}
            </p>
          </div>
        ))}
      </div>

      {/* Verification Note */}
      <div className="mt-4 flex items-start gap-2 rounded-2xl border border-white/[0.07] bg-[#0c0d1b] p-3 text-[11px] text-[#A6A5BD]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#99FFAA]" />
        <p>
          Data synced live from{' '}
          <a
            href="https://github.com/4lwayz/portwatch-vi"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#FFB2C6] hover:text-[#FFF9CB] hover:underline"
          >
            4lwayz/portwatch-vi
          </a>{' '}
          and the GitHub REST API.
        </p>
      </div>
    </aside>
  )
}
