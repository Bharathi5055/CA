/**
 * Starter voyage scene reached via Level Selection or Continue.
 * Supports progressive level completion, star awards, and checkpoint saving.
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
    let levelId = 1;
    let sceneTime = 0;
    let statusBanner = "";
    let earnedStars = 0;
    let completedNow = false;

    const completeBtn = {
      id: "complete",
      label: "COMPLETE STAGE",
      subtitle: "Award stars & unlock next level",
      x: 450,
      y: 422,
      w: 300,
      h: 58,
      primary: true,
    };

    const nextBtn = {
      id: "next",
      label: "NEXT STAGE",
      subtitle: "Sail to the next unlocked chart",
      x: 450,
      y: 422,
      w: 300,
      h: 58,
      primary: true,
    };

    const levelsBtn = {
      id: "levels",
      label: "VOYAGE CHART",
      x: 406,
      y: 504,
      w: 184,
      h: 48,
    };

    const menuBtn = {
      id: "menu",
      label: "MAIN MENU",
      x: 610,
      y: 504,
      w: 184,
      h: 48,
    };

    function persistSave(state, targetLevelId) {
      const level = window.CompassLevels.getLevelById(targetLevelId);
      state.set("savedVoyage", {
        level: level.id,
        title: level.title,
        difficulty: state.get("difficulty", "Navigator"),
        updatedAt: Date.now(),
      });
    }

    function activePrimaryBtn() {
      return completedNow && levelId < window.CompassLevels.LEVELS.length
        ? nextBtn
        : completeBtn;
    }

    function findTarget(x, y) {
      const primary = activePrimaryBtn();
      if (hitTestRect(x, y, primary)) return primary.id;
      if (hitTestRect(x, y, levelsBtn)) return levelsBtn.id;
      if (hitTestRect(x, y, menuBtn)) return menuBtn.id;
      return null;
    }

    return {
      onEnter({ state }, params = {}) {
        hoveredId = null;
        pressedId = null;
        sceneTime = 0;
        completedNow = false;
        earnedStars = 0;

        const existing = state.get("savedVoyage");
        const progress = window.CompassLevels.normalizeProgress(
          state.get("levelProgress")
        );

        if (params.levelId) {
          levelId = Number(params.levelId);
        } else if (params.mode === "continue" && existing && existing.level) {
          levelId = Number(existing.level);
        } else {
          levelId = window.CompassLevels.getHighestUnlocked(progress);
        }

        const level = window.CompassLevels.getLevelById(levelId);
        const entry = progress[level.id];
        if (entry && entry.completed) {
          earnedStars = entry.stars;
          statusBanner = `Previously completed with ${entry.stars}/3 stars`;
        } else {
          statusBanner = `Target Bearing ${level.targetBearing} · Abacus Target ${level.abacusTarget}`;
        }

        persistSave(state, level.id);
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

        if (activated === "complete") {
          const stars = 2 + (Math.random() < 0.55 ? 1 : 0);
          earnedStars = stars;
          completedNow = true;

          const updated = window.CompassLevels.completeLevel(
            state.get("levelProgress"),
            levelId,
            stars
          );
          state.set("levelProgress", updated);

          const hasNext = levelId < window.CompassLevels.LEVELS.length;
          persistSave(state, hasNext ? levelId + 1 : levelId);
          statusBanner = hasNext
            ? `Awarded ${stars}/3 stars · Stage ${levelId + 1} unlocked!`
            : `Awarded ${stars}/3 stars · All voyages complete!`;
          if (sound) sound.playConfirm();
          return;
        }

        if (activated === "next") {
          const nextId = Math.min(window.CompassLevels.LEVELS.length, levelId + 1);
          if (sound) sound.playConfirm();
          scenes.switchTo("game", { mode: "level", levelId: nextId }, { duration: 0.35 });
          return;
        }

        if (activated === "levels") {
          if (sound) sound.playClick();
          scenes.switchTo("levels", {}, { duration: 0.35 });
          return;
        }

        if (activated === "menu") {
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
        }
      },

      onKeyDown(event, { scenes, sound }) {
        if (event.key === "Escape") {
          if (sound) sound.playClick();
          scenes.switchTo("levels", {}, { duration: 0.35 });
        }
      },

      update(dt) {
        sceneTime += dt;
      },

      render(ctx, { config, engine, state, env }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;
        const level = window.CompassLevels.getLevelById(levelId);

        if (env) {
          env.renderBackdrop(ctx, engine);
          env.renderChart(ctx, engine, { showIslands: true, showMachinery: true });
          env.renderAtmosphere(ctx, engine, state, { lightBeam: true });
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

        // Decorative rotating compass emblem
        ctx.save();
        ctx.translate(cx, 178);
        ctx.rotate(sceneTime * 0.25);
        ctx.strokeStyle = colors.brassMuted;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 52, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4;
          ctx.strokeStyle = i % 2 === 0 ? colors.brassBright : colors.brassMuted;
          ctx.lineWidth = i % 2 === 0 ? 2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
          ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 52);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = colors.brass;
        ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(
          `STAGE ${level.numeral}  ·  ${level.region.toUpperCase()}  ·  ${level.difficulty.toUpperCase()}`,
          cx,
          262
        );

        ctx.fillStyle = colors.brassBright;
        ctx.font = "700 40px Georgia, 'Times New Roman', serif";
        ctx.fillText(level.title, cx, 304);

        ctx.fillStyle = colors.textPrimary;
        ctx.font = "500 15px system-ui, -apple-system, sans-serif";
        ctx.fillText(
          `Bearing: ${level.targetBearing}   ·   Abacus Target: ${level.abacusTarget}`,
          cx,
          346
        );

        ctx.fillStyle = completedNow ? "#9ae6b4" : colors.textMuted;
        ctx.font = "400 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(statusBanner, cx, 384);
        ctx.restore();

        const primary = activePrimaryBtn();
        drawNauticalButton(ctx, primary, colors, {
          hovered: hoveredId === primary.id,
          pressed: pressedId === primary.id,
        });
        drawNauticalButton(ctx, levelsBtn, colors, {
          hovered: hoveredId === levelsBtn.id,
          pressed: pressedId === levelsBtn.id,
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
