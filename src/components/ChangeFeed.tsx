import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  ExternalLink,
  FlaskConical,
  GitBranch,
  Skull,
  TrendingUp,
} from 'lucide-react'
import type { ChangeEventType, ChangeFeedEvent } from '../types/telemetry'

interface ChangeFeedProps {
  events: ChangeFeedEvent[]
  onInspectBuild: (buildId: string) => void
}

const FILTER_OPTIONS: { id: 'all' | ChangeEventType; label: string }[] = [
  { id: 'all', label: 'All Activity' },
  { id: 'score_jump', label: 'Score Jumps' },
  { id: 'benchmark', label: 'Benchmarks' },
  { id: 'repo_status', label: 'Repo Status' },
  { id: 'dmca', label: 'DMCA Tombstones' },
]

export function ChangeFeed({ events, onInspectBuild }: ChangeFeedProps) {
  const [filter, setFilter] = useState<'all' | ChangeEventType>('all')

  const filtered =
    filter === 'all' ? events : events.filter((e) => e.type === filter)

  const renderIcon = (type: ChangeEventType) => {
    if (type === 'score_jump') return <TrendingUp className="h-4 w-4 text-[#FFB2C6]" />
    if (type === 'benchmark') return <FlaskConical className="h-4 w-4 text-[#99FFAA]" />
    if (type === 'repo_status') return <GitBranch className="h-4 w-4 text-[#FFDF80]" />
    return <Skull className="h-4 w-4 text-[#F4717C]" />
  }

  return (
    <section aria-label="Live Telemetry Change Feed" className="space-y-4">
      <div className="rs-card-indigo rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-telemetry text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B1A1E8]">
              Leonida Dispatch Feed
            </p>
            <h2 className="mt-1 flex items-center gap-2 font-artdeco text-3xl font-extrabold text-[#FFF9CB]">
              <Activity className="h-5 w-5 text-[#FFB2C6]" />
              <span>Live Change Feed &amp; DMCA Tombstones</span>
            </h2>
            <p className="mt-1 text-xs text-[#A6A5BD]">
              Chronological telemetry stream of milestone jumps, verified lab runs,
              quarantine actions, and takedown history.
            </p>
          </div>
          <span className="font-telemetry text-xs text-[#8A89A6]">
            {filtered.length} events shown
          </span>
        </div>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id
            return (
              <button
                key={opt.id}
                id={`feed-filter-${opt.id}`}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? opt.id === 'dmca'
                      ? 'border-[#F4717C] bg-[#F4717C] text-[#111117]'
                      : 'border-[#FFB2C6] bg-[#FFB2C6] text-[#111117]'
                    : 'border-white/[0.1] bg-[#0c0d1b] text-[#A6A5BD] hover:border-white/25 hover:text-[#FFF9CB]'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Timeline Stream */}
      <div className="space-y-3">
        {filtered.map((evt) => {
          const isDmca = evt.type === 'dmca'
          return (
            <article
              key={evt.id}
              className={`${isDmca ? 'rs-card-rose' : 'rs-card-indigo'} rounded-[22px] p-4 sm:p-5`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      isDmca
                        ? 'border-[#F4717C]/35 bg-[#F4717C]/15'
                        : 'border-white/[0.1] bg-[#0c0d1b]'
                    }`}
                  >
                    {renderIcon(evt.type)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectBuild(evt.buildId)}
                        className="inline-flex items-center gap-1 font-artdeco text-lg font-extrabold text-[#FFF9CB] transition-colors hover:text-[#FFB2C6]"
                      >
                        <span>{evt.buildName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#A6A5BD]" />
                      </button>
                      <span className="font-telemetry text-[11px] text-[#8A89A6]">
                        {evt.relativeTime}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#F5F5F7]">
                      {evt.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#C7BED4]">
                      {evt.detail}
                    </p>

                    {evt.externalUrl && (
                      <div className="mt-2">
                        <a
                          href={evt.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-telemetry text-[11px] font-semibold text-[#FFB2C6] transition-colors hover:text-[#FFF9CB] hover:underline"
                        >
                          <span>
                            {evt.type === 'dmca'
                              ? 'View official GitHub DMCA filing'
                              : 'View release on GitHub'}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    {evt.successorNames && evt.successorNames.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 font-telemetry text-[11px]">
                        <span className="text-[#D4A4B8]">Active Successors:</span>
                        {evt.successorNames.map((name) => (
                          <span
                            key={name}
                            className="rounded-full border border-[#EEFF99]/30 bg-[#EEFF99]/12 px-2.5 py-0.5 text-[#EEFF99]"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {evt.deltaLabel && (
                  <span
                    className={`shrink-0 self-start rounded-full px-3 py-1 font-telemetry text-[11px] font-semibold ${
                      evt.deltaPositive
                        ? 'border border-[#EEFF99]/30 bg-[#EEFF99]/14 text-[#EEFF99]'
                        : 'border border-[#F4717C]/35 bg-[#F4717C]/15 text-[#FFB2C6]'
                    }`}
                  >
                    {evt.deltaLabel}
                  </span>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
