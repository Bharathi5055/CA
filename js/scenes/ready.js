/**
 * Primary ready scene rendered after initialization completes.
 */
(() => {
  "use strict";

  function createReadyScene() {
    let reticleAngle = 0;
    let pulseTween = null;
    let pulseScale = 1;

    return {
      onEnter({ utils }) {
        reticleAngle = 0;
        pulseTween = utils.createTween({
          from: 0.92,
          to: 1,
          duration: 0.65,
          ease: utils.easing.easeOutBack,
          onUpdate(val) {
            pulseScale = val;
          },
        });
      },

      update(dt) {
        reticleAngle = (reticleAngle + dt * 0.4) % (Math.PI * 2);
        if (pulseTween && !pulseTween.done) {
          pulseTween.update(dt);
        }
      },

      render(ctx, { config, engine, state }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;
        const cy = logicalHeight / 2;

        // Full-bleed screen-space grid
        engine.beginScreenSpace();
        const step = 40;
        ctx.save();
        ctx.strokeStyle = colors.gridLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= engine.viewport.cssWidth; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, engine.viewport.cssHeight);
        }
        for (let y = 0; y <= engine.viewport.cssHeight; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(engine.viewport.cssWidth, y);
        }
        ctx.stroke();
        ctx.restore();

        // Centered logical space
        engine.beginLogicalSpace();
        ctx.save();

        ctx.strokeStyle = colors.frameBorder;
        ctx.lineWidth = 2;
        ctx.strokeRect(16, 16, logicalWidth - 32, logicalHeight - 32);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulseScale, pulseScale);

        ctx.strokeStyle = colors.brassMuted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 148, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 114, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating degree ticks
        ctx.save();
        ctx.rotate(reticleAngle);
        ctx.strokeStyle = colors.brass;
        for (let i = 0; i < 12; i += 1) {
          const angle = (i * Math.PI) / 6;
          const isMajor = i % 3 === 0;
          ctx.lineWidth = isMajor ? 2.5 : 1.25;
          const inner = isMajor ? 120 : 132;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
          ctx.lineTo(Math.cos(angle) * 148, Math.sin(angle) * 148);
          ctx.stroke();
        }
        ctx.restore();

        ctx.restore();

        ctx.fillStyle = colors.brass;
        ctx.font = "600 28px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(config.appName, cx, cy - 10);

        const activeScene = state.get("activeScene", "ready");
        ctx.fillStyle = colors.textMuted;
        ctx.font = "400 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(
          `Scene: ${activeScene} · ${engine.fps} FPS · dt ${(engine.deltaTime * 1000).toFixed(1)}ms`,
          cx,
          cy + 24
        );

        ctx.restore();
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createReadyScene = createReadyScene;
})();
