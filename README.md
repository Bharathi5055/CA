# Compass Abacus

Interactive HTML5 Canvas project.

## Project Structure

```text
CA/
├── index.html
├── .gitignore
├── README.md
├── assets/
│   └── .gitkeep
├── css/
│   └── styles.css
└── js/
    ├── config.js
    ├── utils.js
    ├── state.js
    ├── engine.js
    ├── scene.js
    ├── main.js
    └── scenes/
        ├── loading.js
        └── ready.js
```

## Commits

- **Commit 01: Initialize project** — Git repository, folder structure, HTML/CSS/JS starter, responsive HiDPI canvas.
- **Commit 02: Build rendering engine** — `requestAnimationFrame` loop with clamped delta-time updates, FPS tracking, pause/resume, coordinate transforms, easing/tween helpers, and asset preloading utilities.
- **Commit 03: Implement scene management** — Reactive `StateManager`, `SceneManager` with lifecycle hooks and fade transitions, plus `loading` and `ready` scenes.
- **Commit 04: Create loading animation** — Animated nautical opening featuring procedural ocean charts, bathymetric islands, rhumb lines, rotating brass compass rose with oscillating needle, glowing particles, metallic title reveal, and live progress bar.
- **Commit 05: Create main menu** — Premium home screen with animated compass centerpiece, engraved game logo, `Play`, `Continue`, `Instructions`, `Settings`, and `Sound` toggle button powered by procedural Web Audio and reusable Canvas UI primitives.
- **Commit 06: Implement navigation** — Functional navigation across `menu`, `instructions`, `settings`, and `game` scenes with fade transitions, `localStorage` persistence for preferences and saved voyage checkpoints, and keyboard shortcuts (`Esc`, `M`).
- **Commit 07: Create level selection** — 5 individual nautical levels (`Calm Harbor`, `Trade Winds`, `Siren Reef`, `Stormfront`, `Polar Crown`) with difficulty indicators (1–5 pips), locked/unlocked states, completion badges, 0–3 star ratings, dashed voyage route line, and progressive unlocking persisted in `localStorage`.
- **Commit 08: Build nautical environment** — Reusable `NauticalEnvironment` with animated ocean swells, latitude/longitude navigation chart & coordinate labels, dual rhumb-line roses, archipelago contours, distance scale bar, and interlocking brass machinery gears.
- **Commit 09: Add lighting and animations** — Added sweeping lighthouse/lantern beam, breathing ambient center glow, drifting sea-mist ribbons, continuous floating lantern/bioluminescent particles (respecting the Settings toggle), and specular brass corner glints across all scenes.
- **Commit 10: Create abacus system** — Interactive 5-column nautical Soroban abacus (`js/abacus.js`) with mahogany/brass frame, rivets, mooring handles, compass medallion, movable heaven & earth beads with smooth sliding animations, per-column digit/place indicators, live total & target matching, and full integration into the voyage game scene.
