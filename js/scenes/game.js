/**
 * Starter voyage scene reached via Play or Continue from the main menu.
 * Saves checkpoint progress so Continue works immediately across returns & reloads.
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

  function createGameScene() {
    let hoveredId = null;
    let pressedId = null;
    let mode = "new";
    let level = 1;
    let sceneTime = 0;
    let statusBanner = "";

    const advanceBtn = {
      id: "advance",
      label: "ADVANCE STAGE",
      subtitle: "Save checkpoint & sail onward",
      x: 450,
      y: 446,
      w: 300,
      h: 58,
      primary: true,
    };

    const menuBtn = {
      id: "menu",
      label: "SAVE & MENU",
      x: 475,
      y: 526,
      w: 250,
      h: 48,
    };

    function persistSave(state) {
      state.set("savedVoyage", {
        level,
        difficulty: state.get("difficulty", "Navigator"),
        updatedAt: Date.now(),
      });
    }

    function findTarget(x, y) {
      if (hitTestRect(x, y, advanceBtn)) return advanceBtn.id;
      if (hitTestRect(x, y, menuBtn)) return menuBtn.id;
      return null;
    }

    return {
      onEnter({ state }, params = {}) {
        hoveredId = null;
        pressedId = null;
        sceneTime = 0;
        mode = params.mode === "continue" ? "continue" : "new";

        const existing = state.get("savedVoyage");
        if (mode === "continue" && existing && existing.level) {
          level = existing.level;
          statusBanner = `Resumed Stage ${level} from saved voyage`;
        } else {
          level = 1;
          statusBanner = "New voyage started — Stage 1 charted";
          persistSave(state);
        }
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

      onPointerUp(x, y, { state, scenes, sound }) {
        const released = findTarget(x, y);
        const activated = released && released === pressedId ? released : null;
        pressedId = null;
        if (!activated) return;

        if (activated === "advance") {
          level += 1;
          persistSave(state);
          statusBanner = `Checkpoint saved · Reached Stage ${level}`;
          if (sound) sound.playConfirm();
          return;
        }

        if (activated === "menu") {
          persistSave(state);
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
        }
      },

      onKeyDown(event, { state, scenes, sound }) {
        if (event.key === "Escape") {
          persistSave(state);
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
        }
      },

      update(dt) {
        sceneTime += dt;
      },

      render(ctx, { config, engine, state }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;
        const difficulty = state.get("difficulty", "Navigator");

        engine.beginScreenSpace();
        drawOceanBackdrop(
          ctx,
          engine.viewport.cssWidth,
          engine.viewport.cssHeight,
          colors
        );

        engine.beginLogicalSpace();
        drawChartBorder(ctx, logicalWidth, logicalHeight, colors);

        // Decorative rotating compass emblem above stage readout
        ctx.save();
        ctx.translate(cx, 200);
        ctx.rotate(sceneTime * 0.25);
        ctx.strokeStyle = colors.brassMuted;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4;
          ctx.strokeStyle = i % 2 === 0 ? colors.brassBright : colors.brassMuted;
          ctx.lineWidth = i % 2 === 0 ? 2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
          ctx.lineTo(Math.cos(a) * 56, Math.sin(a) * 56);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = colors.brassBright;
        ctx.font = "700 40px Georgia, 'Times New Roman', serif";
        ctx.fillText(`STAGE ${level}`, cx, 304);

        ctx.fillStyle = colors.textPrimary;
        ctx.font = "500 16px system-ui, -apple-system, sans-serif";
        ctx.fillText(`Difficulty: ${difficulty}  ·  Mode: ${mode.toUpperCase()}`, cx, 348);

        ctx.fillStyle = colors.textMuted;
        ctx.font = "400 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(statusBanner, cx, 392);
        ctx.restore();

        drawNauticalButton(ctx, advanceBtn, colors, {
          hovered: hoveredId === advanceBtn.id,
          pressed: pressedId === advanceBtn.id,
        });
        drawNauticalButton(ctx, menuBtn, colors, {
          hovered: hoveredId === menuBtn.id,
          pressed: pressedId === menuBtn.id,
        });

        engine.beginScreenSpace();
        drawVignette(ctx, engine.viewport.cssWidth, engine.viewport.cssHeight);
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createGameScene = createGameScene;
})();
