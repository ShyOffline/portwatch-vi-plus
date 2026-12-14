import type { LiveTelemetryDataset } from '../types/telemetry'
import {
  type RawCommunityBuild,
  type RawEffort,
  type RawGithubRepoMeta,
  type RawLiveSnapshot,
  transformLiveSnapshot,
} from './portwatchAdapter'

const COMMUNITY_RAW_URL =
  'https://raw.githubusercontent.com/4lwayz/portwatch-vi/main/data/community.json'
const TRACKER_RAW_URL =
  'https://raw.githubusercontent.com/4lwayz/portwatch-vi/main/data/tracker.json'

const GH_CACHE_KEY = 'portwatch_vi_plus_gh_meta_v1'
const GH_CACHE_TTL_MS = 15 * 60 * 1000 // 15 minutes to stay well under GitHub 60/hr unauthenticated limit

function isGithubSlug(repo?: string | null): repo is string {
  if (!repo) return false
  if (repo.includes('://') || repo.includes('.xyz') || repo.includes('.org')) return false
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo.trim())
}

function readGhCache(): Record<string, RawGithubRepoMeta> | null {
  try {
    const raw = window.sessionStorage.getItem(GH_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { ts: number; data: Record<string, RawGithubRepoMeta> }
    if (Date.now() - parsed.ts < GH_CACHE_TTL_MS) return parsed.data
  } catch {
    // Ignore storage issues
  }
  return null
}

function writeGhCache(data: Record<string, RawGithubRepoMeta>) {
  try {
    window.sessionStorage.setItem(GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }))
  } catch {
    // Ignore storage issues
  }
}

async function fetchGithubMetaClient(
  slug: string,
  fallback?: RawGithubRepoMeta,
): Promise<RawGithubRepoMeta | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (res.status === 451) return { slug, status: 451, dmcaBlocked: true }
    if (res.status === 404) return { slug, status: 404, missing: true }
    if (!res.ok) return null
    const d = await res.json()
    return {
      slug,
      status: 200,
      stars: d.stargazers_count ?? 0,
      forks: d.forks_count ?? 0,
      openIssues: d.open_issues_count ?? 0,
      pushedAt: d.pushed_at ?? null,
      language: d.language ?? null,
      description: d.description ?? null,
      avatarUrl: d.owner?.avatar_url ?? fallback?.avatarUrl ?? null,
      archived: Boolean(d.archived),
      htmlUrl: d.html_url ?? `https://github.com/${slug}`,
      latestRelease: fallback?.latestRelease ?? null,
    }
  } catch {
    return null
  }
}

export async function fetchLivePortwatchDataset(
  fallbackGithubRepos: Record<string, RawGithubRepoMeta> = {},
  forceGithubRefresh = false,
): Promise<LiveTelemetryDataset> {
  const [communityRes, trackerRes] = await Promise.all([
    fetch(COMMUNITY_RAW_URL, { cache: 'no-store' }),
    fetch(TRACKER_RAW_URL, { cache: 'no-store' }),
  ])

  if (!communityRes.ok || !trackerRes.ok) {
    throw new Error(
      `Live sync failed (community: ${communityRes.status}, tracker: ${trackerRes.status})`,
    )
  }

  const [community, tracker] = await Promise.all([
    communityRes.json() as Promise<{
      updated?: string
      reference?: string
      totals?: { testers: number; reports: number }
      builds?: Record<string, RawCommunityBuild>
    }>,
    trackerRes.json() as Promise<{
      updated?: string
      exe?: RawLiveSnapshot['exe']
      efforts?: RawEffort[]
      nukedBuilds?: RawLiveSnapshot['nukedBuilds']
      dmca?: RawLiveSnapshot['dmca']
      history?: RawLiveSnapshot['history']
      news?: RawLiveSnapshot['news']
      changes?: RawLiveSnapshot['changes']
      headlines?: RawLiveSnapshot['headlines']
    }>,
  ])

  const allEntries = Object.entries(community.builds || {})
  const activeEntries = allEntries
    .filter(
      ([, b]) =>
        b.status === 'testing' &&
        ((b.testers || 0) >= 3 ||
          (b.modes?.off?.score || b.modes?.on?.score || 0) > 0),
    )
    .sort((a, b) => {
      const sa = Math.max(a[1].modes?.off?.score || 0, a[1].modes?.on?.score || 0)
      const sb = Math.max(b[1].modes?.off?.score || 0, b[1].modes?.on?.score || 0)
      return sb - sa || (b[1].testers || 0) - (a[1].testers || 0)
    })

  const retiredEntries = allEntries
    .filter(([, b]) => b.status === 'retired' && (b.testers || 0) >= 130)
    .sort((a, b) => (b[1].testers || 0) - (a[1].testers || 0))
    .slice(0, 8)

  const selectedBuilds = Object.fromEntries([...activeEntries, ...retiredEntries])

  // Enrich top 12 active GitHub repositories live (or use 15-min cache)
  const mergedGithubRepos: Record<string, RawGithubRepoMeta> = {
    ...fallbackGithubRepos,
  }
  const cachedGh = !forceGithubRefresh ? readGhCache() : null
  if (cachedGh) {
    Object.assign(mergedGithubRepos, cachedGh)
  } else {
    const topSlugs = activeEntries
      .map(([, b]) => b.repo)
      .filter(isGithubSlug)
      .slice(0, 8)

    if (topSlugs.length > 0) {
      const firstProbe = await fetchGithubMetaClient(
        topSlugs[0],
        fallbackGithubRepos[topSlugs[0]],
      )
      if (firstProbe) {
        const rest = await Promise.all(
          topSlugs
            .slice(1)
            .map((s) => fetchGithubMetaClient(s, fallbackGithubRepos[s])),
        )
        const freshMap: Record<string, RawGithubRepoMeta> = {}
        for (const item of [firstProbe, ...rest]) {
          if (item) {
            freshMap[item.slug] = item
            mergedGithubRepos[item.slug] = item
          }
        }
        writeGhCache(freshMap)
      }
    }
  }

  const liveSnapshot: RawLiveSnapshot = {
    syncedAt: new Date().toISOString(),
    source: {
      repo: '4lwayz/portwatch-vi',
      communityUpdated: community.updated ?? null,
      trackerUpdated: tracker.updated ?? null,
      reference: community.reference,
    },
    exe: tracker.exe,
    totals: community.totals,
    builds: selectedBuilds,
    efforts: tracker.efforts ?? [],
    nukedBuilds: tracker.nukedBuilds ?? [],
    dmca: (tracker.dmca ?? []).slice(0, 20),
    history: tracker.history ?? [],
    news: (tracker.news ?? []).slice(0, 15),
    changes: (tracker.changes ?? []).slice(0, 25),
    headlines: (tracker.headlines ?? []).slice(0, 15),
    githubRepos: mergedGithubRepos,
  }

  return transformLiveSnapshot(liveSnapshot, 'live')
}
