/**
 * Loading scene demonstrating preloadAssets progress and smooth easing.
 */
(() => {
  "use strict";

  function createLoadingScene() {
    let targetProgress = 0;
    let displayProgress = 0;
    let spinAngle = 0;
    let completed = false;
    let holdTimer = 0;

    return {
      onEnter({ state, utils }) {
        targetProgress = 0;
        displayProgress = 0;
        spinAngle = 0;
        completed = false;
        holdTimer = 0;
        state.update({ loadingProgress: 0, assetsLoaded: false });

        // Placeholder startup manifest ready for future image/data assets.
        const manifest = [
          { key: "calibration", load: () => utils.delay(140).then(() => true) },
          { key: "geometry", load: () => utils.delay(240).then(() => true) },
          { key: "palette", load: () => utils.delay(320).then(() => true) },
        ];

        utils.preloadAssets(manifest, (progress) => {
          targetProgress = progress;
          state.set("loadingProgress", progress);
        }).then((assets) => {
          state.update({ assets, assetsLoaded: true });
          targetProgress = 1;
        });
      },

      update(dt, { scenes, utils }) {
        spinAngle = (spinAngle + dt * 1.4) % (Math.PI * 2);
        displayProgress = utils.lerp(
          displayProgress,
          targetProgress,
          utils.clamp(dt * 8, 0, 1)
        );

        if (targetProgress >= 1 && displayProgress > 0.985) {
          displayProgress = 1;
          holdTimer += dt;
          if (!completed && holdTimer >= 0.25) {
            completed = true;
            scenes.switchTo("ready", {}, { duration: 0.4 });
          }
        }
      },

      render(ctx, { config, engine }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;
        const cy = logicalHeight / 2;
        const radius = 84;
        const pct = Math.round(displayProgress * 100);

        engine.beginLogicalSpace();
        ctx.save();

        // Background track ring
        ctx.strokeStyle = colors.brassMuted;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Progress arc
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * displayProgress;
        ctx.strokeStyle = colors.brass;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.stroke();

        // Subtle orbiting indicator
        const ox = cx + Math.cos(spinAngle) * (radius + 18);
        const oy = cy + Math.sin(spinAngle) * (radius + 18);
        ctx.fillStyle = colors.brassBright;
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI * 2);
        ctx.fill();

        // Labels
        ctx.fillStyle = colors.brass;
        ctx.font = "600 22px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${pct}%`, cx, cy);

        ctx.fillStyle = colors.textMuted;
        ctx.font = "400 14px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText("INITIALIZING COMPASS ABACUS", cx, cy + radius + 42);

        ctx.restore();
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createLoadingScene = createLoadingScene;
})();
