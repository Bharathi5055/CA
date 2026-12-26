/**
 * Interactive voyage game scene featuring the nautical Soroban abacus,
 * target matching, progressive level completion, and star awards.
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
    let statusBanner = "";
    let completedNow = false;
    let abacus = null;

    const resetBtn = {
      id: "reset",
      label: "RESET BEADS",
      x: 205,
      y: 612,
      w: 170,
      h: 44,
    };

    const completeBtn = {
      id: "complete",
      label: "COMPLETE STAGE",
      x: 395,
      y: 612,
      w: 220,
      h: 44,
      primary: true,
    };

    const nextBtn = {
      id: "next",
      label: "NEXT STAGE →",
      x: 395,
      y: 612,
      w: 220,
      h: 44,
      primary: true,
    };

    const levelsBtn = {
      id: "levels",
      label: "VOYAGE CHART",
      x: 635,
      y: 612,
      w: 180,
      h: 44,
    };

    const menuBtn = {
      id: "menu",
      label: "MAIN MENU",
      x: 835,
      y: 612,
      w: 160,
      h: 44,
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
      if (hitTestRect(x, y, resetBtn)) return resetBtn.id;
      if (hitTestRect(x, y, primary)) return primary.id;
      if (hitTestRect(x, y, levelsBtn)) return levelsBtn.id;
      if (hitTestRect(x, y, menuBtn)) return menuBtn.id;
      return null;
    }

    return {
      onEnter({ config, state, sound }, params = {}) {
        hoveredId = null;
        pressedId = null;
        completedNow = false;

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
        abacus = new window.NauticalAbacus({
          x: 230,
          y: 172,
          width: 740,
          height: 356,
          columns: 5,
          config,
        });
        abacus.setTargetValue(level.abacusTarget);
        abacus.onChange = (val) => {
          if (val === level.abacusTarget) {
            statusBanner = `Exact match (${val})! Click Complete Stage for 3 stars.`;
            if (sound) sound.playConfirm();
          } else {
            statusBanner = `Slide beads to match ${level.abacusTarget} · Current: ${val}`;
          }
        };

        const entry = progress[level.id];
        if (entry && entry.completed) {
          statusBanner = `Completed (${entry.stars}/3 ★) · Set ${level.abacusTarget} to replay`;
        } else {
          statusBanner = `Slide beads to match target ${level.abacusTarget} · Top bead = 5, bottom = 1`;
        }

        persistSave(state, level.id);
      },

      onExit({ engine }) {
        engine.canvas.style.cursor = "default";
      },

      onPointerMove(x, y, { engine, sound }) {
        const overBead = abacus ? abacus.handlePointerMove(x, y) : false;
        const next = findTarget(x, y);
        if (next !== hoveredId) {
          hoveredId = next;
          if (hoveredId && sound) sound.playHover();
        }
        engine.canvas.style.cursor = overBead || hoveredId ? "pointer" : "default";
      },

      onPointerDown(x, y, { sound }) {
        if (abacus && abacus.handlePointerClick(x, y, sound)) {
          pressedId = null;
          return;
        }
        pressedId = findTarget(x, y);
      },

      onPointerUp(x, y, { state, scenes, sound }) {
        const released = findTarget(x, y);
        const activated = released && released === pressedId ? released : null;
        pressedId = null;
        if (!activated) return;

        if (activated === "reset") {
          if (abacus) abacus.reset();
          if (sound) sound.playClick();
          return;
        }

        if (activated === "complete") {
          const matched = abacus ? abacus.isTargetMatched() : false;
          const stars = matched ? 3 : 2;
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
            ? `Awarded ${stars}/3 ★ · Stage ${levelId + 1} unlocked!`
            : `Awarded ${stars}/3 ★ · All voyages complete!`;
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
        } else if (event.key === "r" || event.key === "R") {
          if (abacus) abacus.reset();
          if (sound) sound.playClick();
        }
      },

      update(dt) {
        if (abacus) {
          abacus.update(dt);
        }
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

        // Compact nautical header above abacus
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillStyle = colors.brassBright;
        ctx.font = "700 28px Georgia, 'Times New Roman', serif";
        ctx.fillText(`STAGE ${level.numeral}  ·  ${level.title.toUpperCase()}`, cx, 66);

        ctx.fillStyle = colors.textMuted;
        ctx.font = "400 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(
          `${level.region}  ·  ${level.difficulty}  ·  Bearing ${level.targetBearing}`,
          cx,
          96
        );
        ctx.restore();

        // Render interactive Soroban Abacus
        if (abacus) {
          abacus.render(ctx);
        }

        // Dynamic feedback banner just above bottom bar
        const matched = abacus && abacus.isTargetMatched();
        ctx.save();
        ctx.textAlign = "center";
        ctx.fillStyle = completedNow || matched ? "#9ae6b4" : colors.textMuted;
        ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(statusBanner, cx, 594);
        ctx.restore();

        // Bottom control buttons
        const primary = activePrimaryBtn();
        drawNauticalButton(ctx, resetBtn, colors, {
          hovered: hoveredId === resetBtn.id,
          pressed: pressedId === resetBtn.id,
        });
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
