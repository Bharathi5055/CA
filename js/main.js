(() => {
  "use strict";

  const config = window.COMPASS_ABACUS_CONFIG;
  const stage = document.getElementById("canvas-stage");
  const canvas = document.getElementById("abacus-canvas");
  const statusEl = document.getElementById("viewport-status");

  if (!stage || !canvas) {
    throw new Error("Compass Abacus: required canvas elements are missing.");
  }

  let reticleAngle = 0;

  function drawGrid(ctx, width, height) {
    const step = 40;
    ctx.save();
    ctx.strokeStyle = config.colors.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }

    ctx.stroke();
    ctx.restore();
  }

  function drawCompassReticle(ctx, engine) {
    const { logicalWidth, logicalHeight, colors } = config;
    const cx = logicalWidth / 2;
    const cy = logicalHeight / 2;

    ctx.save();
    ctx.strokeStyle = colors.frameBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, logicalWidth - 32, logicalHeight - 32);

    ctx.strokeStyle = colors.brassMuted;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating degree marker driven by delta-time
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(reticleAngle);
    ctx.strokeStyle = colors.brass;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 116, Math.sin(a) * 116);
      ctx.lineTo(Math.cos(a) * 140, Math.sin(a) * 140);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = colors.brass;
    ctx.font = "600 28px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(config.appName, cx, cy - 10);

    ctx.fillStyle = colors.textMuted;
    ctx.font = "400 15px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(
      `Engine Active · ${engine.fps} FPS · dt ${(engine.deltaTime * 1000).toFixed(1)}ms`,
      cx,
      cy + 24
    );

    ctx.restore();
  }

  function updateStatus(engine) {
    if (!statusEl) return;
    const { cssWidth, cssHeight, dpr } = engine.viewport;
    statusEl.textContent = `${cssWidth}×${cssHeight} @ ${dpr}x · ${engine.fps} FPS`;
  }

  const engine = new window.RenderEngine({
    canvas,
    container: stage,
    config,
    onUpdate(dt, eng) {
      reticleAngle = (reticleAngle + dt * 0.45) % (Math.PI * 2);
      if (eng.frameCount % 15 === 0) {
        updateStatus(eng);
      }
    },
    onRender(ctx, eng) {
      eng.beginScreenSpace();
      drawGrid(ctx, eng.viewport.cssWidth, eng.viewport.cssHeight);

      eng.beginLogicalSpace();
      drawCompassReticle(ctx, eng);
    },
    onResize() {
      if (typeof engine !== "undefined") {
        updateStatus(engine);
      }
    },
  });

  updateStatus(engine);
  engine.start();

  window.CompassAbacus = {
    engine,
    config,
    utils: window.CompassUtils,
  };
})();
