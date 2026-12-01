# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-01

### Added
- Export all focus sessions as CSV (date, finish time, minutes, tasks) from the Focus rhythm card.

### Changed
- Service worker cache renamed to `pomodoro-zen-v2`, so updated assets replace the old shell.

## [1.0.0] - 2026-12-01

### Added
- Pomodoro timer with focus, short-break and long-break phases, configurable lengths and long-break interval, and optional auto-start.
- Wall-clock based timing that survives background tabs and page reloads.
- Session task list with pomodoro estimates. Finished focus blocks are credited to the active task.
- Focus stats: a 14-day bar chart with an average line, plus today, streak and all-time totals.
- Ambient sounds (rain, waves, deep) and chimes synthesised with the Web Audio API.
- System notifications at the end of each phase.
- Clay, Sage and Dusk accent themes with light and dark modes. `?theme=` overrides the mode.
- Keyboard shortcuts and a help dialog.
- Installable PWA: manifest, icons and an offline service worker.
- `?demo` sample data for trying the app.
- CI (lint, svelte-check, Vitest, build), GitHub Pages deployment and tagged releases with a portable zip.

[Unreleased]: https://github.com/IvanowGG/pomodoro-zen/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/IvanowGG/pomodoro-zen/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/IvanowGG/pomodoro-zen/releases/tag/v1.0.0
