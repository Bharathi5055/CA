(() => {
  "use strict";

  const STORAGE_KEYS = Object.freeze({
    particles: "compass_abacus_particles_enabled",
    difficulty: "compass_abacus_difficulty",
    save: "compass_abacus_saved_voyage",
    levelProgress: "compass_abacus_level_progress",
  });

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      if (value === null || value === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  const config = window.COMPASS_ABACUS_CONFIG;
  const stage = document.getElementById("canvas-stage");
  const canvas = document.getElementById("abacus-canvas");
  const statusEl = document.getElementById("viewport-status");

  if (!stage || !canvas) {
    throw new Error("Compass Abacus: required canvas elements are missing.");
  }

  const state = new window.StateManager({
    activeScene: "loading",
    loadingProgress: 0,
    assetsLoaded: false,
    assets: {},
    soundEnabled: true,
    particlesEnabled: readStorage(STORAGE_KEYS.particles, true),
    difficulty: readStorage(STORAGE_KEYS.difficulty, "Navigator"),
    savedVoyage: readStorage(STORAGE_KEYS.save, null),
    levelProgress: window.CompassLevels.normalizeProgress(
      readStorage(STORAGE_KEYS.levelProgress, null)
    ),
  });

  // Persist user preferences and voyage checkpoints automatically
  state.subscribe("particlesEnabled", (val) =>
    writeStorage(STORAGE_KEYS.particles, Boolean(val))
  );
  state.subscribe("difficulty", (val) =>
    writeStorage(STORAGE_KEYS.difficulty, val)
  );
  state.subscribe("savedVoyage", (val) =>
    writeStorage(STORAGE_KEYS.save, val)
  );
  state.subscribe("levelProgress", (val) =>
    writeStorage(STORAGE_KEYS.levelProgress, val)
  );

  const sound = new window.SoundManager(state);
  const env = new window.NauticalEnvironment(config);
  const scenes = new window.SceneManager({ config, state, sound, env });

  scenes.register("loading", window.CompassScenes.createLoadingScene());
  scenes.register("menu", window.CompassScenes.createMenuScene());
  scenes.register("levels", window.CompassScenes.createLevelsScene());
  scenes.register("instructions", window.CompassScenes.createInstructionsScene());
  scenes.register("settings", window.CompassScenes.createSettingsScene());
  scenes.register("game", window.CompassScenes.createGameScene());
  scenes.register("ready", window.CompassScenes.createReadyScene());

  function updateStatus(eng) {
    if (!statusEl || !eng) return;
    const { cssWidth, cssHeight, dpr } = eng.viewport;
    const sceneName = state.get("activeScene", "—");
    statusEl.textContent = `${sceneName} · ${cssWidth}×${cssHeight} @ ${dpr}x · ${eng.fps} FPS`;
  }

  const engine = new window.RenderEngine({
    canvas,
    container: stage,
    config,
    onUpdate(dt, eng) {
      env.update(dt);
      scenes.update(dt);
      if (eng.frameCount % 15 === 0) {
        updateStatus(eng);
      }
    },
    onRender(ctx, eng) {
      scenes.render(ctx, eng);
    },
    onResize(viewport) {
      scenes.onResize(viewport);
      if (typeof engine !== "undefined") {
        updateStatus(engine);
      }
    },
  });

  scenes.attachEngine(engine);

  canvas.addEventListener("pointermove", (e) => {
    const pt = engine.screenToLogical(e.clientX, e.clientY);
    scenes.handlePointerMove(pt.x, pt.y);
  });

  canvas.addEventListener("pointerdown", (e) => {
    const pt = engine.screenToLogical(e.clientX, e.clientY);
    scenes.handlePointerDown(pt.x, pt.y);
  });

  canvas.addEventListener("pointerup", (e) => {
    const pt = engine.screenToLogical(e.clientX, e.clientY);
    scenes.handlePointerUp(pt.x, pt.y);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "m" || e.key === "M") {
      sound.toggle();
      return;
    }
    scenes.handleKeyDown(e);
  });

  state.subscribe("activeScene", () => updateStatus(engine));

  scenes.switchTo("loading", {}, { duration: 0 });
  updateStatus(engine);
  engine.start();

  window.CompassAbacus = {
    config,
    utils: window.CompassUtils,
    state,
    sound,
    env,
    engine,
    scenes,
  };
})();
