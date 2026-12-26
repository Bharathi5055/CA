/**
 * Instructions scene explaining Compass Abacus mechanics and controls.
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

  const GUIDE_CARDS = [
    {
      title: "01 · COMPASS BEARING",
      lines: [
        "Align the brass compass needle",
        "with each target bearing on",
        "the nautical chart.",
      ],
    },
    {
      title: "02 · ABACUS COUNTING",
      lines: [
        "Slide upper and lower beads",
        "to encode headings, distances,",
        "and sea-route calculations.",
      ],
    },
    {
      title: "03 · CHART PROGRESSION",
      lines: [
        "Complete each leg of the voyage",
        "to save your checkpoint and",
        "resume anytime via Continue.",
      ],
    },
    {
      title: "04 · CONTROLS & AUDIO",
      lines: [
        "Click / tap buttons directly.",
        "Press M to toggle sound.",
        "Press Esc to return to Menu.",
      ],
    },
  ];

  function createInstructionsScene() {
    let hoveredId = null;
    let pressedId = null;
    const backBtn = {
      id: "back",
      label: "BACK TO MENU",
      x: 475,
      y: 590,
      w: 250,
      h: 50,
      primary: true,
    };

    return {
      onEnter() {
        hoveredId = null;
        pressedId = null;
      },

      onExit({ engine }) {
        engine.canvas.style.cursor = "default";
      },

      onPointerMove(x, y, { engine, sound }) {
        const next = hitTestRect(x, y, backBtn) ? backBtn.id : null;
        if (next !== hoveredId) {
          hoveredId = next;
          if (hoveredId && sound) sound.playHover();
        }
        engine.canvas.style.cursor = hoveredId ? "pointer" : "default";
      },

      onPointerDown(x, y) {
        pressedId = hitTestRect(x, y, backBtn) ? backBtn.id : null;
      },

      onPointerUp(x, y, { scenes, sound }) {
        const released = hitTestRect(x, y, backBtn) ? backBtn.id : null;
        const activated = released && released === pressedId ? released : null;
        pressedId = null;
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
        ctx.fillText("INSTRUCTIONS", cx, 102);

        ctx.fillStyle = colors.textMuted;
        ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText("FIELD GUIDE FOR NAVIGATORS", cx, 138);

        // 2x2 grid of nautical guide cards
        const cardW = 420;
        const cardH = 166;
        const gapX = 36;
        const gapY = 26;
        const startX = cx - (cardW * 2 + gapX) / 2;
        const startY = 186;

        GUIDE_CARDS.forEach((card, index) => {
          const col = index % 2;
          const row = Math.floor(index / 2);
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          ctx.fillStyle = "rgba(9, 22, 41, 0.82)";
          ctx.strokeStyle = colors.frameBorder;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(x, y, cardW, cardH, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = colors.brassBright;
          ctx.font = "700 15px Georgia, 'Times New Roman', serif";
          ctx.textAlign = "left";
          ctx.fillText(card.title, x + 28, y + 38);

          ctx.strokeStyle = colors.brassMuted;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 28, y + 54);
          ctx.lineTo(x + cardW - 28, y + 54);
          ctx.stroke();

          ctx.fillStyle = colors.textPrimary;
          ctx.font = "400 15px system-ui, -apple-system, sans-serif";
          card.lines.forEach((line, lineIdx) => {
            ctx.fillText(line, x + 28, y + 84 + lineIdx * 26);
          });
        });

        ctx.restore();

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
  window.CompassScenes.createInstructionsScene = createInstructionsScene;
})();
