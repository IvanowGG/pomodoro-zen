<div align="center">

<img src="public/icon.svg" width="88" alt="Pomodoro Zen logo" />

# Pomodoro Zen

**A calm, offline-first Pomodoro timer with session tasks, daily focus stats and generated ambient sound.**

[![CI](https://github.com/IvanowGG/pomodoro-zen/actions/workflows/ci.yml/badge.svg)](https://github.com/IvanowGG/pomodoro-zen/actions/workflows/ci.yml)
[![Pages](https://github.com/IvanowGG/pomodoro-zen/actions/workflows/pages.yml/badge.svg)](https://ivanowgg.github.io/pomodoro-zen/)
[![Release](https://img.shields.io/github/v/release/IvanowGG/pomodoro-zen?sort=semver)](https://github.com/IvanowGG/pomodoro-zen/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)

[**Open the app →**](https://ivanowgg.github.io/pomodoro-zen/)

<img src="docs/screenshots/home-light.png" alt="Pomodoro Zen in light mode with tasks and a 14-day focus chart" width="900" />

</div>

## Features

- **Pomodoro cycles**: focus, short break and long break, with configurable lengths and a long break every *N* blocks. Skipping a focus block never earns a long break.
- **Accurate timing**: the clock runs from wall time (`endsAt`), not by counting ticks, so it stays correct in background tabs and survives a page reload.
- **Session tasks**: add tasks with a pomodoro estimate. Each finished focus block is credited to the first open task, and progress pips show spent against estimated blocks.
- **Focus stats**: a 14-day bar chart of focus minutes with a dashed average line, plus today, current streak and all-time totals. Export every session as **CSV** for spreadsheets.
- **Ambient sound generated live with the Web Audio API**: *Rain* (filtered pink noise), *Waves* (brown noise swelling with an LFO) and *Deep* (low-passed brown noise). No audio files are shipped, so there is no copyrighted audio.
- **Chimes and notifications**: a soft synthesised bell plays at the end of each phase, and a system notification appears (permission is asked on the first Start).
- **Themes**: three accent palettes (Clay, Sage, Dusk), light and dark modes, and an accent that shifts between focus and break.
- **Keyboard first**: every action has a shortcut (see below).
- **Installable PWA that works offline**: web manifest, icons and a service worker that caches the app shell.
- **Private**: everything is stored in `localStorage` in your browser. No accounts, servers or tracking.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

## Installation

| Way | How |
| --- | --- |
| **Use it online** | Open `https://ivanowgg.github.io/pomodoro-zen/` and choose *Install app* in the address bar to get a standalone, offline window. |
| **Release zip** | Download `pomodoro-zen-vX.Y.Z.zip` from [Releases](https://github.com/IvanowGG/pomodoro-zen/releases), unzip it, and serve the folder with any static server (`npx serve .`). It is built with relative paths, so any folder works. |
| **From source** | `npm install && npm run build`. The static site is written to `dist/`. |
| **Your own GitHub Pages** | Fork the repo and set *Settings → Pages → Source* to **GitHub Actions**. `pages.yml` builds with your repository name as the base path. |

## Usage

1. Type what you're working on in **Session tasks** and set an estimate (the clock icon).
2. Press <kbd>Space</kbd> or **Start**. The ring fills as the block runs, and the browser tab title shows the remaining time.
3. When the block ends you hear a chime and get a notification. The block is logged in **Focus rhythm** and credited to your current task. The timer then moves to a break.
4. Choose an ambient sound under the dial and set its volume with the slider.

### Keyboard shortcuts

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| <kbd>Space</kbd> | Start / pause | <kbd>N</kbd> | Focus the new-task field |
| <kbd>R</kbd> | Reset current phase | <kbd>M</kbd> | Cycle ambient sound |
| <kbd>S</kbd> | Skip to next phase | <kbd>D</kbd> | Toggle dark mode |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> | Focus / short / long break | <kbd>T</kbd> | Cycle colour theme |
| <kbd>,</kbd> | Settings | <kbd>?</kbd> | Shortcut help |

## Configuration

Open **Settings** (<kbd>,</kbd>) to change these. Values are clamped to sensible ranges and saved locally.

| Setting | Default | Range |
| --- | --- | --- |
| Focus length | 25 min | 1–180 |
| Short break | 5 min | 1–60 |
| Long break | 15 min | 1–120 |
| Long break every | 4 blocks | 1–12 |
| Auto-start next phase | off | on / off |

### URL parameters

| Parameter | Effect |
| --- | --- |
| `?theme=dark` / `?theme=light` | Force a colour mode (this does not overwrite your saved choice) |
| `?demo` | Load sample tasks and 14 days of sample stats. Nothing is saved. |
| `?demo=running` | Sample data with a focus block already 9 minutes in |
| `?demo=help` | Open the shortcuts dialog |

### Build variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_PATH` | `/pomodoro-zen/` | Base URL for `vite build` and `vite preview` (`./` for a portable build) |

## Screenshots

| Light | Dark, running |
| --- | --- |
| ![Light mode](docs/screenshots/home-light.png) | ![Dark mode with a running timer](docs/screenshots/running-dark.png) |
| ![Dark mode](docs/screenshots/home-dark.png) | ![Keyboard shortcuts dialog](docs/screenshots/shortcuts.png) |

<p align="center">
  <img src="docs/screenshots/mobile-light.png" width="260" alt="Mobile, light" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-dark.png" width="260" alt="Mobile, dark, running" />
</p>

## Architecture

The timing, task and stats rules are pure TypeScript functions with no DOM access. The Svelte components only hold state, render it and connect it to browser APIs.

```
src/
├── App.svelte               # state (Svelte 5 runes), tick loop, shortcuts, layout
├── app.css                  # design tokens: light/dark + 3 accent palettes
├── main.ts                  # mount + service worker registration (prod only)
├── components/
│   ├── Tasks.svelte         # session task list
│   ├── Stats.svelte         # KPIs + SVG bar chart
│   ├── Modal.svelte         # <dialog> wrapper
│   ├── SettingsDialog.svelte
│   └── HelpDialog.svelte
└── lib/
    ├── timer.ts             # pure state machine: start/pause/advance/cycle
    ├── tasks.ts             # immutable task-list operations
    ├── stats.ts             # daily totals, streak, summaries
    ├── audio.ts             # noise generators + Web Audio SoundEngine
    ├── storage.ts           # namespaced, fault-tolerant localStorage
    ├── notify.ts            # Notification API (via service worker when present)
    └── demo.ts              # ?demo sample data
public/
├── sw.js                    # offline cache (stale-while-revalidate)
├── manifest.webmanifest
└── icon.svg, icon-192.png, icon-512.png
```

The timer state is `{ phase, completed, running, endsAt, remainingMs }`. While the timer runs, the remaining time is always `endsAt - now`. Every 250 ms the app reads the current time, and when the remaining time reaches zero it calls `advance()`.

## Development & tests

```bash
npm run dev       # Vite dev server
npm run lint      # ESLint (TypeScript + Svelte)
npm run check     # svelte-check type checking, warnings fail the run
npm test          # Vitest (unit tests + a jsdom component test)
npm run build     # production build to dist/
npm run preview   # serve dist/ at http://localhost:4301/pomodoro-zen/
```

There are 34 tests. They cover the timer state machine (pause and resume, cycle order, skip rules, auto-start, clamping), the stats maths (month boundaries, streak, CSV escaping), task operations, the noise generators (bounded output, deterministic, brown smoother than pink), storage fallbacks, and mounting the `Tasks` component.

CI runs lint, type checking, tests and the build on every push. `pages.yml` deploys to GitHub Pages, and `release.yml` attaches a portable zip to every `v*` tag.

## Roadmap

- [ ] Import stats from CSV (export already works)
- [ ] Weekly goal and heatmap calendar view
- [ ] Per-task focus history
- [ ] Optional ticking sound and custom chime choice

## License

[MIT](LICENSE) © Ivailo Ivanov
