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
