/**
 * Settings scene with persisted audio, ambient particles, difficulty,
 * and saved-voyage reset controls.
 */
(() => {
  "use strict";

  const {
    hitTestRect,
    drawOceanBackdrop,
    drawVignette,
    drawChartBorder,
    drawNauticalButton,
  } = window.CompassUI;

  const DIFFICULTIES = ["Voyager", "Navigator", "Admiral"];

  function createSettingsScene() {
    let hoveredId = null;
    let pressedId = null;
    let feedbackText = "";
    let feedbackTimer = 0;
    let buttons = [];

    function syncButtons(config, state) {
      const cx = config.logicalWidth / 2;
      const soundOn = Boolean(state.get("soundEnabled", true));
      const particlesOn = Boolean(state.get("particlesEnabled", true));
      const difficulty = state.get("difficulty", "Navigator");
      const hasSave = Boolean(state.get("savedVoyage"));

      buttons = [
        {
          id: "sound",
          label: soundOn ? "ON" : "OFF",
          x: cx + 70,
          y: 210,
          w: 170,
          h: 46,
          primary: soundOn,
        },
        {
          id: "particles",
          label: particlesOn ? "ON" : "OFF",
          x: cx + 70,
          y: 288,
          w: 170,
          h: 46,
          primary: particlesOn,
        },
        {
          id: "difficulty",
          label: difficulty.toUpperCase(),
          x: cx + 70,
          y: 366,
          w: 170,
          h: 46,
        },
        {
          id: "reset",
          label: hasSave ? "RESET SAVE" : "NO SAVE",
          x: cx + 70,
          y: 444,
          w: 170,
          h: 46,
          disabled: !hasSave,
        },
        {
          id: "back",
          label: "BACK TO MENU",
          x: cx - 125,
          y: 576,
          w: 250,
          h: 50,
          primary: true,
        },
      ];
    }

    function findTarget(x, y) {
      for (const btn of buttons) {
        if (!btn.disabled && hitTestRect(x, y, btn)) {
          return btn.id;
        }
      }
      return null;
    }

    return {
      onEnter({ config, state }) {
        hoveredId = null;
        pressedId = null;
        feedbackText = "";
        feedbackTimer = 0;
        syncButtons(config, state);
      },

      onExit({ engine }) {
        engine.canvas.style.cursor = "default";
      },

      onPointerMove(x, y, { engine, sound }) {
        const next = findTarget(x, y);
        if (next !== hoveredId) {
          hoveredId = next;
          if (hoveredId && sound) sound.playHover();
        }
        engine.canvas.style.cursor = hoveredId ? "pointer" : "default";
      },

      onPointerDown(x, y) {
        pressedId = findTarget(x, y);
      },

      onPointerUp(x, y, { config, state, scenes, sound }) {
        const released = findTarget(x, y);
        const activated = released && released === pressedId ? released : null;
        pressedId = null;
        if (!activated) return;

        if (activated === "sound") {
          if (sound) sound.toggle();
          syncButtons(config, state);
          feedbackText = state.get("soundEnabled")
            ? "Sound effects enabled"
            : "Sound effects muted";
          feedbackTimer = 2.0;
          return;
        }

        if (activated === "particles") {
          const next = !state.get("particlesEnabled", true);
          state.set("particlesEnabled", next);
          if (sound) sound.playToggle(next);
          syncButtons(config, state);
          feedbackText = next
            ? "Ambient particles enabled"
            : "Ambient particles disabled";
          feedbackTimer = 2.0;
          return;
        }

        if (activated === "difficulty") {
          const current = state.get("difficulty", "Navigator");
          const idx = DIFFICULTIES.indexOf(current);
          const next = DIFFICULTIES[(idx + 1) % DIFFICULTIES.length];
          state.set("difficulty", next);
          if (sound) sound.playClick();
          syncButtons(config, state);
          feedbackText = `Difficulty set to ${next}`;
          feedbackTimer = 2.0;
          return;
        }

        if (activated === "reset") {
          state.set("savedVoyage", null);
          state.set("levelProgress", window.CompassLevels.getDefaultProgress());
          if (sound) sound.playClick();
          syncButtons(config, state);
          feedbackText = "Saved voyage & level progress cleared";
          feedbackTimer = 2.2;
          return;
        }

        if (activated === "back") {
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
        }
      },

      onKeyDown(event, { scenes, sound }) {
        if (event.key === "Escape") {
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
        }
      },

      update(dt, { config, state }) {
        syncButtons(config, state);
        if (feedbackTimer > 0) {
          feedbackTimer = Math.max(0, feedbackTimer - dt);
          if (feedbackTimer === 0) {
            feedbackText = "";
          }
        }
      },

      render(ctx, { config, engine, state, env }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;

        if (env) {
          env.renderBackdrop(ctx, engine);
          env.renderChart(ctx, engine, { showIslands: false, showMachinery: true });
          env.renderAtmosphere(ctx, engine, state, { lightBeam: false });
        } else {
          engine.beginScreenSpace();
          drawOceanBackdrop(
            ctx,
            engine.viewport.cssWidth,
            engine.viewport.cssHeight,
            colors
          );
        }

        engine.beginLogicalSpace();
        drawChartBorder(ctx, logicalWidth, logicalHeight, colors);

        ctx.save();
        ctx.fillStyle = colors.brassBright;
        ctx.font = "700 36px Georgia, 'Times New Roman', serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SETTINGS", cx, 102);

        ctx.fillStyle = colors.textMuted;
        ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText("SHIP PREFERENCES & AUDIO CONTROLS", cx, 138);

        // Panel backdrop
        const panelX = cx - 290;
        const panelY = 180;
        const panelW = 580;
        const panelH = 342;
        ctx.fillStyle = "rgba(9, 22, 41, 0.82)";
        ctx.strokeStyle = colors.frameBorder;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(panelX, panelY, panelW, panelH, 12);
        ctx.fill();
        ctx.stroke();

        const rows = [
          { label: "Sound Effects", hint: "UI clicks & chimes (M)", y: 233 },
          { label: "Ambient Particles", hint: "Glowing ocean dust", y: 311 },
          { label: "Voyage Difficulty", hint: "Voyager / Navigator / Admiral", y: 389 },
          { label: "Saved Progress", hint: "Clears Continue checkpoint", y: 467 },
        ];

        rows.forEach((row, idx) => {
          ctx.textAlign = "left";
          ctx.fillStyle = colors.ivory;
          ctx.font = "600 17px system-ui, -apple-system, sans-serif";
          ctx.fillText(row.label, panelX + 38, row.y - 8);

          ctx.fillStyle = colors.textMuted;
          ctx.font = "400 12px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(row.hint, panelX + 38, row.y + 14);

          if (idx < rows.length - 1) {
            ctx.strokeStyle = "rgba(212, 175, 110, 0.12)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 32, row.y + 39);
            ctx.lineTo(panelX + panelW - 32, row.y + 39);
            ctx.stroke();
          }
        });

        if (feedbackText) {
          ctx.textAlign = "center";
          ctx.fillStyle = colors.brassBright;
          ctx.font = "500 14px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(feedbackText, cx, 548);
        }

        ctx.restore();

        buttons.forEach((btn) => {
          drawNauticalButton(ctx, btn, colors, {
            hovered: hoveredId === btn.id,
            pressed: pressedId === btn.id,
          });
        });

        engine.beginScreenSpace();
        drawVignette(ctx, engine.viewport.cssWidth, engine.viewport.cssHeight);
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createSettingsScene = createSettingsScene;
})();
