(() => {
  "use strict";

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
  });

  const scenes = new window.SceneManager({ config, state });
  scenes.register("loading", window.CompassScenes.createLoadingScene());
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
  state.subscribe("activeScene", () => updateStatus(engine));

  scenes.switchTo("loading", {}, { duration: 0 });
  updateStatus(engine);
  engine.start();

  window.CompassAbacus = {
    config,
    utils: window.CompassUtils,
    state,
    engine,
    scenes,
  };
})();
