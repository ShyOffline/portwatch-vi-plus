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
    if (type === 'score_jump') return <TrendingUp className="h-4 w-4 text-[#00F0FF]" />
    if (type === 'benchmark') return <FlaskConical className="h-4 w-4 text-[#10B981]" />
    if (type === 'repo_status') return <GitBranch className="h-4 w-4 text-[#F59E0B]" />
    return <Skull className="h-4 w-4 text-[#FF2A85]" />
  }

  return (
    <section aria-label="Live Telemetry Change Feed" className="space-y-4">
      <div className="telemetry-card rounded-2xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#F1F5FB]">
              <Activity className="h-5 w-5 text-[#00F0FF]" />
              <span>Live Change Feed &amp; DMCA Tombstones</span>
            </h2>
            <p className="mt-1 text-xs text-[#8B97AF]">
              Chronological telemetry stream of milestone jumps, verified lab runs,
              quarantine actions, and takedown history.
            </p>
          </div>
          <span className="font-telemetry text-xs text-[#7D89A1]">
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
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? opt.id === 'dmca'
                      ? 'border-[#FF2A85]/45 bg-[#FF2A85]/15 text-[#FF7AB4]'
                      : 'border-[#00F0FF]/45 bg-[#00F0FF]/14 text-[#00F0FF]'
                    : 'border-white/[0.08] bg-[#0B0E15] text-[#8B97AF] hover:text-white'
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
              className={`telemetry-card rounded-2xl p-4 sm:p-5 ${
                isDmca ? 'border-[#FF2A85]/30 bg-[#171018]' : ''
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isDmca
                        ? 'border-[#FF2A85]/35 bg-[#FF2A85]/12'
                        : 'border-white/[0.08] bg-[#0D1018]'
                    }`}
                  >
                    {renderIcon(evt.type)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectBuild(evt.buildId)}
                        className="inline-flex items-center gap-1 font-display text-sm font-bold text-[#F1F5FB] transition-colors hover:text-[#00F0FF]"
                      >
                        <span>{evt.buildName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#7D89A1]" />
                      </button>
                      <span className="font-telemetry text-[11px] text-[#6B778F]">
                        {evt.relativeTime}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#E2E9F5]">
                      {evt.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A0B8]">
                      {evt.detail}
                    </p>

                    {evt.externalUrl && (
                      <div className="mt-2">
                        <a
                          href={evt.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-telemetry text-[11px] font-medium text-[#00F0FF] hover:underline"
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
                        <span className="text-[#B8879D]">Active Successors:</span>
                        {evt.successorNames.map((name) => (
                          <span
                            key={name}
                            className="rounded border border-[#00F0FF]/25 bg-[#00F0FF]/10 px-2 py-0.5 text-[#00F0FF]"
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
                    className={`shrink-0 self-start rounded-md px-2.5 py-1 font-telemetry text-[11px] font-semibold ${
                      evt.deltaPositive
                        ? 'border border-[#00F0FF]/25 bg-[#00F0FF]/12 text-[#00F0FF]'
                        : 'border border-[#FF2A85]/30 bg-[#FF2A85]/12 text-[#FF7AB4]'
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
