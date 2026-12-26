/**
 * Level selection scene displaying 5 progressive nautical levels with
 * difficulty indicators, locked/unlocked states, completion badges, and stars.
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

  const DIFFICULTY_COLORS = Object.freeze({
    1: "#68d391",
    2: "#63b3ed",
    3: "#f6ad55",
    4: "#ed8936",
    5: "#fc8181",
  });

  function drawStar(ctx, cx, cy, outerR, innerR, filled, fillColor, strokeColor) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawPadlock(ctx, cx, cy, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;

    // Shackle
    ctx.beginPath();
    ctx.arc(cx, cy - 5, 7, Math.PI, 0, false);
    ctx.stroke();

    // Body
    ctx.beginPath();
    ctx.roundRect(cx - 10, cy - 4, 20, 15, 3);
    ctx.fill();

    // Keyhole cutout
    ctx.fillStyle = "#0b192d";
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 1, cy + 3, 2, 4.5);
    ctx.restore();
  }

  function createLevelsScene() {
    let hoveredId = null;
    let pressedId = null;
    let sceneTime = 0;
    let noticeText = "";
    let noticeTimer = 0;
    let cards = [];

    const backBtn = {
      id: "back",
      label: "BACK TO MENU",
      x: 475,
      y: 602,
      w: 250,
      h: 48,
    };

    function buildCards(config) {
      const { LEVELS } = window.CompassLevels;
      const cardW = 196;
      const cardH = 304;
      const gap = 22;
      const totalW = LEVELS.length * cardW + (LEVELS.length - 1) * gap;
      const startX = (config.logicalWidth - totalW) / 2;
      const waveOffsets = [18, -14, 10, -18, 6];

      cards = LEVELS.map((level, idx) => ({
        level,
        id: `level-${level.id}`,
        x: startX + idx * (cardW + gap),
        y: 220 + waveOffsets[idx],
        w: cardW,
        h: cardH,
      }));
    }

    function findTarget(x, y) {
      if (hitTestRect(x, y, backBtn)) return backBtn.id;
      for (const card of cards) {
        if (hitTestRect(x, y, card)) {
          return card.id;
        }
      }
      return null;
    }

    function drawRouteLine(ctx, progress, colors) {
      if (cards.length < 2) return;
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -sceneTime * 16;

      for (let i = 0; i < cards.length - 1; i += 1) {
        const a = cards[i];
        const b = cards[i + 1];
        const unlockedNext = Boolean(
          progress[b.level.id] && progress[b.level.id].unlocked
        );
        ctx.strokeStyle = unlockedNext
          ? "rgba(244, 219, 164, 0.45)"
          : "rgba(148, 163, 184, 0.22)";
        ctx.beginPath();
        ctx.moveTo(a.x + a.w / 2, a.y + a.h / 2);
        ctx.lineTo(b.x + b.w / 2, b.y + b.h / 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    function drawLevelCard(ctx, card, entry, colors, { hovered, pressed }) {
      const { level } = card;
      const unlocked = Boolean(entry && entry.unlocked);
      const completed = Boolean(entry && entry.completed);
      const stars = (entry && entry.stars) || 0;
      const diffColor = DIFFICULTY_COLORS[level.difficultyRank] || colors.brass;

      const scale = unlocked
        ? pressed
          ? 0.975
          : hovered
          ? 1.04
          : 1
        : 1;
      const cx = card.x + card.w / 2;
      const cy = card.y + card.h / 2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-card.w / 2, -card.h / 2);

      if (hovered && unlocked) {
        ctx.shadowColor = completed
          ? "rgba(104, 211, 145, 0.34)"
          : "rgba(244, 219, 164, 0.38)";
        ctx.shadowBlur = 22;
      }

      // Card surface
      ctx.fillStyle = unlocked
        ? hovered
          ? "rgba(18, 46, 78, 0.94)"
          : "rgba(9, 23, 43, 0.88)"
        : "rgba(8, 16, 29, 0.72)";
      ctx.strokeStyle = !unlocked
        ? "rgba(148, 163, 184, 0.24)"
        : completed
        ? "rgba(104, 211, 145, 0.72)"
        : hovered
        ? colors.brassBright
        : colors.frameBorder;
      ctx.lineWidth = hovered && unlocked ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(0, 0, card.w, card.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Top numeral badge
      ctx.beginPath();
      ctx.arc(card.w / 2, 42, 22, 0, Math.PI * 2);
      ctx.fillStyle = unlocked
        ? completed
          ? "rgba(104, 211, 145, 0.16)"
          : "rgba(212, 175, 110, 0.16)"
        : "rgba(148, 163, 184, 0.08)";
      ctx.strokeStyle = unlocked
        ? completed
          ? "#68d391"
          : colors.brassBright
        : "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = unlocked
        ? completed
          ? "#9ae6b4"
          : colors.brassBright
        : colors.textMuted;
      ctx.font = "700 18px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(level.numeral, card.w / 2, 43);

      // Title & region
      ctx.fillStyle = unlocked ? colors.ivory : "rgba(148, 163, 184, 0.58)";
      ctx.font = "700 18px Georgia, 'Times New Roman', serif";
      ctx.fillText(level.title, card.w / 2, 92);

      ctx.fillStyle = unlocked ? colors.textMuted : "rgba(148, 163, 184, 0.42)";
      ctx.font = "400 12px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(level.region, card.w / 2, 114);

      // Difficulty label + 5-pip indicator
      ctx.fillStyle = unlocked ? diffColor : "rgba(148, 163, 184, 0.4)";
      ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(level.difficulty.toUpperCase(), card.w / 2, 148);

      const pipStartX = card.w / 2 - 28;
      for (let i = 0; i < 5; i += 1) {
        const active = i < level.difficultyRank;
        ctx.fillStyle = !unlocked
          ? "rgba(148, 163, 184, 0.2)"
          : active
          ? diffColor
          : "rgba(148, 163, 184, 0.22)";
        ctx.beginPath();
        ctx.arc(pipStartX + i * 14, 166, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Divider
      ctx.strokeStyle = unlocked
        ? "rgba(212, 175, 110, 0.16)"
        : "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(22, 188);
      ctx.lineTo(card.w - 22, 188);
      ctx.stroke();

      // Stars row or padlock
      if (unlocked) {
        const starXs = [card.w / 2 - 34, card.w / 2, card.w / 2 + 34];
        starXs.forEach((sx, idx) => {
          const isFilled = idx < stars;
          drawStar(
            ctx,
            sx,
            218,
            12.5,
            5.5,
            isFilled,
            "#f4dba4",
            isFilled ? "#f4dba4" : "rgba(212, 175, 110, 0.42)"
          );
        });
      } else {
        drawPadlock(ctx, card.w / 2, 220, "rgba(148, 163, 184, 0.55)");
      }

      // Bottom status badge
      const badgeY = 258;
      const badgeW = card.w - 42;
      const badgeH = 28;
      const badgeX = 21;

      ctx.fillStyle = !unlocked
        ? "rgba(15, 23, 42, 0.65)"
        : completed
        ? "rgba(104, 211, 145, 0.16)"
        : "rgba(212, 175, 110, 0.14)";
      ctx.strokeStyle = !unlocked
        ? "rgba(148, 163, 184, 0.25)"
        : completed
        ? "rgba(104, 211, 145, 0.6)"
        : "rgba(212, 175, 110, 0.48)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = !unlocked
        ? "rgba(148, 163, 184, 0.65)"
        : completed
        ? "#9ae6b4"
        : colors.brassBright;
      ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(
        !unlocked ? "LOCKED" : completed ? "✓ COMPLETED" : "SAIL STAGE",
        card.w / 2,
        badgeY + badgeH / 2 + 0.5
      );

      ctx.restore();
    }

    return {
      onEnter({ config }) {
        hoveredId = null;
        pressedId = null;
        sceneTime = 0;
        noticeText = "";
        noticeTimer = 0;
        buildCards(config);
      },

      onExit({ engine }) {
        engine.canvas.style.cursor = "default";
      },

      onPointerMove(x, y, { engine, state, sound }) {
        const next = findTarget(x, y);
        const progress = window.CompassLevels.normalizeProgress(
          state.get("levelProgress")
        );
        const isUnlockedCard =
          next &&
          next.startsWith("level-") &&
          progress[Number(next.replace("level-", ""))]?.unlocked;
        const interactive = next === "back" || isUnlockedCard;

        if (next !== hoveredId) {
          hoveredId = next;
          if (interactive && sound) sound.playHover();
        }
        engine.canvas.style.cursor = interactive ? "pointer" : "default";
      },

      onPointerDown(x, y) {
        pressedId = findTarget(x, y);
      },

      onPointerUp(x, y, { state, scenes, sound }) {
        const released = findTarget(x, y);
        const activated = released && released === pressedId ? released : null;
        pressedId = null;
        if (!activated) return;

        if (activated === "back") {
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
          return;
        }

        if (activated.startsWith("level-")) {
          const levelId = Number(activated.replace("level-", ""));
          const progress = window.CompassLevels.normalizeProgress(
            state.get("levelProgress")
          );
          if (progress[levelId] && progress[levelId].unlocked) {
            if (sound) sound.playConfirm();
            scenes.switchTo(
              "game",
              { mode: "level", levelId },
              { duration: 0.4 }
            );
          } else {
            if (sound) sound.playClick();
            noticeText = `Complete Stage ${levelId - 1} to unlock this voyage`;
            noticeTimer = 2.4;
          }
        }
      },

      onKeyDown(event, { scenes, sound }) {
        if (event.key === "Escape") {
          if (sound) sound.playClick();
          scenes.switchTo("menu", {}, { duration: 0.35 });
        }
      },

      update(dt) {
        sceneTime += dt;
        if (noticeTimer > 0) {
          noticeTimer = Math.max(0, noticeTimer - dt);
          if (noticeTimer === 0) {
            noticeText = "";
          }
        }
      },

      render(ctx, { config, engine, state, env }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;
        const {
          MAX_STARS,
          LEVELS,
          normalizeProgress,
          getTotalStars,
          getCompletedCount,
        } = window.CompassLevels;
        const progress = normalizeProgress(state.get("levelProgress"));
        const totalStars = getTotalStars(progress);
        const completedCount = getCompletedCount(progress);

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

        // Header
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = colors.brassBright;
        ctx.font = "700 36px Georgia, 'Times New Roman', serif";
        ctx.fillText("VOYAGE CHART", cx, 88);

        ctx.fillStyle = colors.textMuted;
        ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(
          `COMPLETED ${completedCount}/${LEVELS.length}   ·   STARS ${totalStars}/${MAX_STARS}`,
          cx,
          126
        );
        ctx.restore();

        // Connecting dashed route line
        drawRouteLine(ctx, progress, colors);

        // 5 level cards
        cards.forEach((card) => {
          drawLevelCard(ctx, card, progress[card.level.id], colors, {
            hovered: hoveredId === card.id,
            pressed: pressedId === card.id,
          });
        });

        // Optional locked feedback message
        if (noticeText) {
          ctx.save();
          ctx.textAlign = "center";
          ctx.fillStyle = "#f6ad55";
          ctx.font = "500 14px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.fillText(noticeText, cx, 574);
          ctx.restore();
        }

        drawNauticalButton(ctx, backBtn, colors, {
          hovered: hoveredId === backBtn.id,
          pressed: pressedId === backBtn.id,
        });

        engine.beginScreenSpace();
        drawVignette(ctx, engine.viewport.cssWidth, engine.viewport.cssHeight);
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createLevelsScene = createLevelsScene;
})();
