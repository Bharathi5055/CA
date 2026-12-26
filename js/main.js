(() => {
  "use strict";

  const config = window.COMPASS_ABACUS_CONFIG;
  const stage = document.getElementById("canvas-stage");
  const canvas = document.getElementById("abacus-canvas");
  const statusEl = document.getElementById("viewport-status");
  const ctx = canvas.getContext("2d");

  if (!stage || !canvas || !ctx) {
    throw new Error("Compass Abacus: required canvas elements are missing.");
  }

  /**
   * Current responsive viewport metrics mapping CSS pixels, device pixels,
   * and a centered logical coordinate space.
   */
  const viewport = {
    cssWidth: 0,
    cssHeight: 0,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  };

  function computeViewport(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, config.maxDpr);
    const scaleX = width / config.logicalWidth;
    const scaleY = height / config.logicalHeight;
    const scale = Math.min(scaleX, scaleY);

    viewport.cssWidth = width;
    viewport.cssHeight = height;
    viewport.dpr = dpr;
    viewport.scale = scale;
    viewport.offsetX = (width - config.logicalWidth * scale) / 2;
    viewport.offsetY = (height - config.logicalHeight * scale) / 2;
  }

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    computeViewport(width, height);

    canvas.width = Math.round(width * viewport.dpr);
    canvas.height = Math.round(height * viewport.dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    if (statusEl) {
      statusEl.textContent = `${width}×${height} @ ${viewport.dpr}x`;
    }

    render();
  }

  function drawGrid(context, width, height) {
    const step = 40;
    context.save();
    context.strokeStyle = config.colors.gridLine;
    context.lineWidth = 1;
    context.beginPath();

    for (let x = 0; x <= width; x += step) {
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += step) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }

    context.stroke();
    context.restore();
  }

  function drawLogicalFrame(context) {
    const { logicalWidth, logicalHeight, colors } = config;
    const cx = logicalWidth / 2;
    const cy = logicalHeight / 2;

    // Outer logical coordinate frame
    context.save();
    context.strokeStyle = colors.frameBorder;
    context.lineWidth = 2;
    context.strokeRect(16, 16, logicalWidth - 32, logicalHeight - 32);

    // Subtle compass crosshair placeholder
    context.strokeStyle = colors.brassMuted;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(cx, cy, 140, 0, Math.PI * 2);
    context.stroke();

    context.beginPath();
    context.arc(cx, cy, 108, 0, Math.PI * 2);
    context.stroke();

    context.beginPath();
    context.moveTo(cx - 175, cy);
    context.lineTo(cx + 175, cy);
    context.moveTo(cx, cy - 175);
    context.lineTo(cx, cy + 175);
    context.stroke();

    // Title label
    context.fillStyle = colors.brass;
    context.font = "600 28px system-ui, -apple-system, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(config.appName, cx, cy - 10);

    context.fillStyle = colors.textMuted;
    context.font = "400 15px ui-monospace, SFMono-Regular, Menlo, monospace";
    context.fillText(
      `Canvas Ready · Logical ${logicalWidth}×${logicalHeight}`,
      cx,
      cy + 24
    );

    context.restore();
  }

  function render() {
    // Reset transform and clear in device pixels
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = config.colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Switch to CSS pixel space for full-bleed background grid
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    drawGrid(ctx, viewport.cssWidth, viewport.cssHeight);

    // Switch to centered, aspect-preserving logical coordinate space
    ctx.setTransform(
      viewport.dpr * viewport.scale,
      0,
      0,
      viewport.dpr * viewport.scale,
      viewport.dpr * viewport.offsetX,
      viewport.dpr * viewport.offsetY
    );
    drawLogicalFrame(ctx);
  }

  // Expose minimal API for upcoming commits
  window.CompassAbacus = {
    canvas,
    ctx,
    viewport,
    resize: resizeCanvas,
    render,
  };

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => resizeCanvas());
    observer.observe(stage);
  } else {
    window.addEventListener("resize", resizeCanvas);
  }

  resizeCanvas();
})();
