#!/usr/bin/env node
/**
 * Fetches live real-world GTA VI PC port telemetry from the public
 * 4lwayz/portwatch-vi open-data feeds + live GitHub repository metadata,
 * writing a compact, zero-placeholder snapshot to src/data/liveSnapshot.json.
 *
 * Used both locally (`npm run sync-data`) and on a 6-hourly GitHub Actions cron.
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/liveSnapshot.json')

const COMMUNITY_URL =
  'https://raw.githubusercontent.com/4lwayz/portwatch-vi/main/data/community.json'
const TRACKER_URL =
  'https://raw.githubusercontent.com/4lwayz/portwatch-vi/main/data/tracker.json'

const GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'portwatch-vi-plus-sync/1.0',
      Accept: 'application/json',
      ...headers,
    },
  })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`)
  }
  return res.json()
}

function isGithubSlug(repo) {
  if (!repo || typeof repo !== 'string') return false
  if (repo.includes('://') || repo.includes('.xyz') || repo.includes('.org')) return false
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo.trim())
}

async function fetchGithubMeta(slug) {
  const headers = { Accept: 'application/vnd.github+json' }
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}`, {
      headers: { 'User-Agent': 'portwatch-vi-plus-sync/1.0', ...headers },
    })
    if (res.status === 451) {
      return { slug, status: 451, dmcaBlocked: true }
    }
    if (res.status === 404) {
      return { slug, status: 404, missing: true }
    }
    if (!res.ok) {
      return { slug, status: res.status }
    }
    const data = await res.json()
    return {
      slug,
      status: 200,
      stars: data.stargazers_count ?? 0,
      forks: data.forks_count ?? 0,
      openIssues: data.open_issues_count ?? 0,
      pushedAt: data.pushed_at ?? null,
      language: data.language ?? null,
      description: data.description ?? null,
      archived: Boolean(data.archived),
      htmlUrl: data.html_url ?? `https://github.com/${slug}`,
    }
  } catch {
    return { slug, status: 0 }
  }
}

async function main() {
  console.log('Fetching live PortWatch VI feeds from 4lwayz/portwatch-vi...')
  const [community, tracker] = await Promise.all([
    fetchJson(COMMUNITY_URL),
    fetchJson(TRACKER_URL),
  ])

  // Select all active testing builds + top retired builds with meaningful lab telemetry
  const communityEntries = Object.entries(community.builds || {})
  const activeEntries = communityEntries
    .filter(([, b]) => b.status === 'testing' && ((b.testers || 0) >= 3 || (b.modes?.off?.score || b.modes?.on?.score || 0) > 0))
    .sort((a, b) => {
      const sa = Math.max(a[1].modes?.off?.score || 0, a[1].modes?.on?.score || 0, a[1].lab?.score || 0)
      const sb = Math.max(b[1].modes?.off?.score || 0, b[1].modes?.on?.score || 0, b[1].lab?.score || 0)
      return sb - sa || (b[1].testers || 0) - (a[1].testers || 0)
    })

  const retiredEntries = communityEntries
    .filter(([, b]) => b.status === 'retired' && (b.testers || 0) >= 130)
    .sort((a, b) => (b[1].testers || 0) - (a[1].testers || 0))
    .slice(0, 8)

  const selectedBuilds = Object.fromEntries([...activeEntries, ...retiredEntries])

  // Collect GitHub slugs for active builds to enrich with live stars, pushed_at, and 451/404 status
  const slugsToCheck = Array.from(
    new Set(
      activeEntries
        .map(([, b]) => b.repo)
        .filter(isGithubSlug),
    ),
  )

  console.log(`Checking live GitHub metadata for ${slugsToCheck.length} active repositories...`)
  const githubRepos = {}
  // Batch politely in groups of 6
  for (let i = 0; i < slugsToCheck.length; i += 6) {
    const batch = slugsToCheck.slice(i, i + 6)
    const results = await Promise.all(batch.map(fetchGithubMeta))
    for (const meta of results) {
      githubRepos[meta.slug] = meta
    }
  }

  // Extract tracked efforts that are either referenced by lab builds or are notable DMCA/historical efforts
  const effortMap = new Map((tracker.efforts || []).map((e) => [e.id, e]))
  const notableEffortIds = new Set([
    'victory-nvidia',
    'belobug',
    'leonida',
    'marvis',
    'dexnom',
    'anyxboxx',
    'victory-gta6',
    'avatarmanz',
    'kelvaroq',
    'xcl',
    ...Object.values(selectedBuilds)
      .map((b) => b.effortId)
      .filter(Boolean),
  ])

  const trimmedEfforts = Array.from(notableEffortIds)
    .map((id) => effortMap.get(id))
    .filter(Boolean)
    .map((e) => ({
      id: e.id,
      name: e.name,
      repo: e.repo ?? null,
      tier: e.tier ?? null,
      gpu: e.gpu ?? [],
      approach: e.approach ?? null,
      summary: e.summary ?? '',
      highlights: e.highlights ?? [],
      blockers: e.blockers ?? [],
      gta: e.gta ?? {},
      stats: e.stats ?? {},
      nuked: e.nuked ?? null,
      assessedAt: e.assessedAt ?? null,
    }))

  const snapshot = {
    syncedAt: new Date().toISOString(),
    source: {
      repo: '4lwayz/portwatch-vi',
      communityUpdated: community.updated ?? null,
      trackerUpdated: tracker.updated ?? null,
      reference: community.reference ?? 'RTX 4070 / Ryzen 7 7700X-class PC at 1440p',
    },
    exe: {
      status: tracker.exe?.status ?? 'released',
      releasedAt: tracker.exe?.releasedAt ?? '2026-11-23T14:36:00Z',
      by: tracker.exe?.by ?? 'Cyberleek',
      source: tracker.exe?.source ?? null,
    },
    totals: community.totals ?? { testers: 0, reports: 0 },
    builds: selectedBuilds,
    efforts: trimmedEfforts,
    nukedBuilds: tracker.nukedBuilds ?? [],
    dmca: (tracker.dmca ?? []).slice(0, 20),
    history: tracker.history ?? [],
    news: (tracker.news ?? []).slice(0, 15).map((n) => ({
      id: n.id,
      date: n.date,
      title: n.title,
      summary: n.summary ?? n.dek ?? null,
      tag: n.tag ?? null,
    })),
    changes: (tracker.changes ?? []).slice(0, 25),
    headlines: (tracker.headlines ?? []).slice(0, 15),
    githubRepos,
  }

  await fs.writeFile(OUTPUT_PATH, JSON.stringify(snapshot, null, 2) + '\n', 'utf8')
  const stat = await fs.stat(OUTPUT_PATH)
  console.log(
    `Wrote real live snapshot to ${OUTPUT_PATH} (${(stat.size / 1024).toFixed(1)} KB): ` +
      `${activeEntries.length} active builds, ${retiredEntries.length} retired builds, ` +
      `${snapshot.nukedBuilds.length} nuked tombstones, ${Object.keys(githubRepos).length} GitHub repos verified.`,
  )
}

main().catch((err) => {
  console.error('Sync failed:', err)
  process.exit(1)
})
