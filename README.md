# PortWatch VI+

[![Live Dashboard](https://img.shields.io/badge/Live%20Dashboard-shyoffline.github.io%2Fportwatch--vi--plus-00F0FF?style=for-the-badge&logo=githubpages&logoColor=0A0B0F)](https://shyoffline.github.io/portwatch-vi-plus/)
[![Deploy Status](https://github.com/ShyOffline/portwatch-vi-plus/actions/workflows/deploy.yml/badge.svg)](https://github.com/ShyOffline/portwatch-vi-plus/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](LICENSE)

> **Launch the Live App:** **[https://shyoffline.github.io/portwatch-vi-plus/](https://shyoffline.github.io/portwatch-vi-plus/)** — opens directly in your browser with zero installation required.

**PortWatch VI+** is an open-source, data-rich community telemetry dashboard tracking unofficial GTA VI PC compatibility layers, static recompilation projects, replicated 3D vs. 2D benchmarks, VRAM requirements, and DMCA takedown history—inspired by `portwatch-vi.xyz`, rebuilt with strict verification hygiene, hardware-aware FPS modeling, and zero ad/malware clutter.

> **Legal & Safety Disclaimer:** PortWatch VI+ is strictly an informational telemetry tracker and benchmark aggregator. **No copyrighted game files, leaked console executables, decrypted assets, or encryption keys are hosted or linked anywhere in this repository.** PortWatch VI+ is not affiliated with Rockstar Games or Take-Two Interactive. Beware of fraudulent "GTA VI 60 FPS Repack" installers circulating online—legitimate open-source compatibility layers never bundle copyrighted game data.

---

## Features

- **Hero Status Telemetry Banner:** Unambiguous live verdict (`BOOTABLE / EARLY PLAYABLE`) with an explicit **2D Menu vs. 3D Open-World** split so menu frame rates are never conflated with real gameplay, plus live counters for Days Since Console Launch, Days Since Executable Drop, Active Projects, Verified Lab Builds, and DMCA Tombstones.
- **"The Race" Interactive Leaderboard:**
  - Unified **0–100 Playability Score** derived from 5 transparent weighted sub-metrics (*Boot & Menus 15%*, *3D Rendering & Lighting 25%*, *3D In-Game Frame Rate 25%*, *Audio & Input 15%*, *Stability / Saves 20%*).
  - **Strict 3-Tier Quarantine:** Separates **Lab Verified** builds (25+ independent testers) from **Unverified / Self-Reported** claims and **Archived / DMCA Tombstones**.
  - Global **RT On / RT Off** and **Native vs. Upscaled / Frame Gen** toggles, hardware/OS filter pills (NVIDIA, AMD, Intel, Windows, Linux Proton/VKD3D, Handhelds), live search, sorting, mini trend sparklines, and expandable drawers featuring 30-day Recharts dual-axis progression graphs and known bugs.
- **Interactive "Will It Run On My PC?" FPS & VRAM Estimator:** Select your GPU or handheld APU (RTX 5090 through GTX 1660, RX 9070 XT, Arc B580, ROG Ally X, Legion Go 2), System RAM (16/32/64 GB), OS, and resolution (1080p/1440p/4K) to estimate 2D Menu vs. 3D Avg & 1% Low FPS, detect VRAM bottlenecks, and recommend the best-fit build.
- **Side-by-Side Build Comparator:** Compare any 2 or 3 tracked projects with a 5-axis Recharts RadarChart overlay and winner-highlighted comparison matrix.
- **Live Change Feed, Personal Watchlist & Official PC Port Radar:** Filterable activity & DMCA tombstone feed, `localStorage`-persisted Watchlist tracking score/FPS gains since starring with **JSON Export/Import**, and a separated Official Rockstar / SteamDB PC Port Radar sidebar.
- **Community Benchmark Submission Modal:** Log a new 3D test run with milestone checkboxes and watch the dashboard recalculate rolling metrics, sample counts, and Change Feed entries live.

---

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite 8
- **Styling:** Tailwind CSS v4 (Obsidian Telemetry Lab aesthetic with `Space Grotesk`, `Plus Jakarta Sans`, and `JetBrains Mono`)
- **Charts & Icons:** Recharts + Lucide React

---

## Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/ShyOffline/portwatch-vi-plus.git
cd portwatch-vi-plus

# 2. Install dependencies
npm install

# 3. Start the local dev server
npm run dev

# 4. Type-check and build for production
npm run build
```

---

## Live Data Architecture & Attribution

PortWatch VI+ displays **real, current community telemetry** (zero fictional placeholder ports) powered by two synchronized layers:

1. **Client-Side Live Sync (`src/services/liveSync.ts`):** On page load (and via the **Live Sync** button in the top navigation bar), the dashboard fetches fresh live data directly from the public [`4lwayz/portwatch-vi`](https://github.com/4lwayz/portwatch-vi) open-data feeds (`data/community.json` & `data/tracker.json`) and enriches active projects via the public **GitHub REST API** (live star counts, latest push timestamps, and live HTTP `404`/`451` DMCA status).
2. **Automated 2-Hourly Snapshot Sync (`scripts/sync-live-data.mjs`):** A scheduled GitHub Actions workflow runs every **2 hours** (`15 */2 * * *`) to refresh `src/data/liveSnapshot.json` with the latest PortWatch Lab data, GitHub Releases & changelogs, live `github/dmca` Take-Two notices, and Google News RSS headlines, then automatically redeploys GitHub Pages.

To refresh the local snapshot manually at any time:

```bash
npm run sync-data
```

---

## Deployment

This repository ships ready to deploy on both **GitHub Pages** and **Vercel**:

- **GitHub Pages:** Includes `.github/workflows/deploy.yml` to automatically build and publish `dist/` on every push to `main` (enable **Settings → Pages → Source: GitHub Actions**).
- **Vercel:** Includes `vercel.json` for zero-config SPA deployment.

---

## License

Released under the [MIT License](LICENSE).
