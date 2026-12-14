#!/usr/bin/env node
/**
 * Fetches live real-world GTA VI PC port telemetry from the public
 * 4lwayz/portwatch-vi open-data feeds + live GitHub repository metadata
 * and latest GitHub Releases (tags, release dates, and changelogs),
 * writing a compact snapshot to src/data/liveSnapshot.json.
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
      'User-Agent': 'portwatch-vi-plus-sync/1.1',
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

function truncateClean(text, maxLen = 360) {
  if (text.length <= maxLen) return text
  const cut = text.slice(0, maxLen)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s-]+$/, '')}…`
}

function extractReleaseNotes(body) {
  if (!body || typeof body !== 'string') return []
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const bullets = []
  for (const line of lines) {
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const cleaned = line
        .replace(/^[-*]\s+/, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .trim()
      if (cleaned.length > 10) {
        bullets.push(truncateClean(cleaned, 360))
      }
    }
    if (bullets.length >= 6) break
  }

  if (bullets.length === 0) {
    const fallback = lines
      .filter((l) => !l.startsWith('#') && !l.startsWith('!['))
      .slice(0, 3)
      .map((l) =>
        truncateClean(
          l
            .replace(/^>\s*/, '')
            .replace(/\*\*(.*?)\*\*/g, '$1')
            .replace(/`([^`]+)`/g, '$1')
            .trim(),
          320,
        ),
      )
      .filter((l) => l.length > 12)
    return fallback
  }

  return bullets
}

async function fetchGithubMeta(slug, fetchRelease = false) {
  const headers = { Accept: 'application/vnd.github+json' }
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}`, {
      headers: { 'User-Agent': 'portwatch-vi-plus-sync/1.1', ...headers },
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

    let latestRelease = null
    if (fetchRelease) {
      try {
        const relRes = await fetch(
          `https://api.github.com/repos/${slug}/releases/latest`,
          { headers: { 'User-Agent': 'portwatch-vi-plus-sync/1.1', ...headers } },
        )
        if (relRes.ok) {
          const rel = await relRes.json()
          latestRelease = {
            tag: rel.tag_name ?? null,
            name: rel.name || rel.tag_name || null,
            publishedAt: rel.published_at ?? null,
            htmlUrl: rel.html_url ?? null,
            highlights: extractReleaseNotes(rel.body),
          }
        }
      } catch {
        // Optional release info
      }
    }

    return {
      slug,
      status: 200,
      stars: data.stargazers_count ?? 0,
      forks: data.forks_count ?? 0,
      openIssues: data.open_issues_count ?? 0,
      pushedAt: data.pushed_at ?? null,
      language: data.language ?? null,
      description: data.description ?? null,
      avatarUrl: data.owner?.avatar_url ?? null,
      archived: Boolean(data.archived),
      htmlUrl: data.html_url ?? `https://github.com/${slug}`,
      latestRelease,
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

  const communityEntries = Object.entries(community.builds || {})
  const activeEntries = communityEntries
    .filter(
      ([, b]) =>
        b.status === 'testing' &&
        ((b.testers || 0) >= 3 ||
          (b.modes?.off?.score || b.modes?.on?.score || 0) > 0),
    )
    .sort((a, b) => {
      const sa = Math.max(
        a[1].modes?.off?.score || 0,
        a[1].modes?.on?.score || 0,
        a[1].lab?.score || 0,
      )
      const sb = Math.max(
        b[1].modes?.off?.score || 0,
        b[1].modes?.on?.score || 0,
        b[1].lab?.score || 0,
      )
      return sb - sa || (b[1].testers || 0) - (a[1].testers || 0)
    })

  const retiredEntries = communityEntries
    .filter(([, b]) => b.status === 'retired' && (b.testers || 0) >= 130)
    .sort((a, b) => (b[1].testers || 0) - (a[1].testers || 0))
    .slice(0, 8)

  const selectedBuilds = Object.fromEntries([...activeEntries, ...retiredEntries])

  const slugsToCheck = Array.from(
    new Set(activeEntries.map(([, b]) => b.repo).filter(isGithubSlug)),
  )

  console.log(
    `Checking live GitHub metadata & latest releases for ${slugsToCheck.length} active repositories...`,
  )
  const githubRepos = {}
  for (let i = 0; i < slugsToCheck.length; i += 6) {
    const batch = slugsToCheck.slice(i, i + 6)
    const results = await Promise.all(
      batch.map((slug, idx) => fetchGithubMeta(slug, i + idx < 15)),
    )
    for (const meta of results) {
      githubRepos[meta.slug] = meta
    }
  }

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
      reference: community.reference ?? 'RTX 4070 / Ryzen 7 7700X-class PC at 1440p upscaled to 4K',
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
  const relCount = Object.values(githubRepos).filter((r) => r.latestRelease).length
  console.log(
    `Wrote real live snapshot (${(stat.size / 1024).toFixed(1)} KB): ` +
      `${activeEntries.length} active builds, ${relCount} latest GitHub releases captured.`,
  )
}

main().catch((err) => {
  console.error('Sync failed:', err)
  process.exit(1)
})
