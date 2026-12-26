/**
 * Premium main menu scene with animated brass compass, engraved logo,
 * glowing ocean ambiance, and interactive Play / Continue / Instructions /
 * Settings / Sound controls.
 */
(() => {
  "use strict";

  const {
    hitTestRect,
    hitTestCircle,
    drawOceanBackdrop,
    drawVignette,
    drawChartBorder,
    drawNauticalButton,
    drawSoundButton,
  } = window.CompassUI;

  function createParticles(count, width, height) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        radius: 1 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        speed: 1.2 + Math.random() * 2.2,
        alpha: 0.2 + Math.random() * 0.45,
        kind: Math.random() < 0.35 ? "sea" : "gold",
      });
    }
    return list;
  }

  function createMenuScene() {
    let sceneTime = 0;
    let ringAngle = 0;
    let needleAngle = 0;
    let hoveredId = null;
    let pressedId = null;
    let particles = [];
    let buttons = [];
    let soundCircle = { cx: 1126, cy: 76, r: 24 };

    function buildLayout(config, state) {
      const cx = config.logicalWidth / 2;
      const hasSave = Boolean(state.get("savedVoyage"));
      const savedLevel = hasSave ? state.get("savedVoyage").level || 1 : null;

      soundCircle = { cx: config.logicalWidth - 74, cy: 76, r: 24 };

      buttons = [
        {
          id: "play",
          label: "PLAY VOYAGE",
          subtitle: "Begin a new journey",
          x: cx - 150,
          y: 428,
          w: 300,
          h: 62,
          primary: true,
        },
        {
          id: "continue",
          label: "CONTINUE",
          subtitle: hasSave ? `Resume Stage ${savedLevel}` : "No saved voyage",
          x: cx - 150,
          y: 506,
          w: 300,
          h: 54,
          disabled: !hasSave,
        },
        {
          id: "instructions",
          label: "INSTRUCTIONS",
          x: cx - 150,
          y: 576,
          w: 144,
          h: 48,
        },
        {
          id: "settings",
          label: "SETTINGS",
          x: cx + 6,
          y: 576,
          w: 144,
          h: 48,
        },
      ];
    }

    function drawBackgroundChart(ctx, config) {
      const { logicalWidth, logicalHeight, colors } = config;
      const driftX = Math.sin(sceneTime * 0.14) * 6;
      const driftY = Math.cos(sceneTime * 0.11) * 4;

      ctx.save();
      ctx.strokeStyle = colors.chartLine;
      ctx.lineWidth = 1;
      for (let x = 90; x < logicalWidth; x += 140) {
        ctx.beginPath();
        ctx.moveTo(x + driftX * 0.4, 0);
        ctx.lineTo(x + driftX * 0.4, logicalHeight);
        ctx.stroke();
      }
      for (let y = 70; y < logicalHeight; y += 120) {
        ctx.beginPath();
        ctx.moveTo(0, y + driftY * 0.4);
        ctx.lineTo(logicalWidth, y + driftY * 0.4);
        ctx.stroke();
      }

      // Radiating rhumb lines centered on compass rose
      const roseX = logicalWidth / 2;
      const roseY = 205;
      ctx.strokeStyle = "rgba(212, 175, 110, 0.09)";
      for (let i = 0; i < 16; i += 1) {
        const angle = (i * Math.PI * 2) / 16;
        ctx.beginPath();
        ctx.moveTo(roseX, roseY);
        ctx.lineTo(
          roseX + Math.cos(angle) * 1400,
          roseY + Math.sin(angle) * 1400
        );
        ctx.stroke();
      }

      // Large subtle decorative arcs on left and right margins
      ctx.strokeStyle = "rgba(212, 175, 110, 0.1)";
      ctx.setLineDash([5, 8]);
      ctx.beginPath();
      ctx.arc(140, 360, 260, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(logicalWidth - 140, 360, 260, Math.PI - 0.8, Math.PI + 0.8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    function drawParticles(ctx) {
      ctx.save();
      particles.forEach((p) => {
        const twinkle = 0.5 + 0.5 * Math.sin(sceneTime * p.speed + p.phase);
        const a = p.alpha * twinkle;
        const gr = p.radius * 4.2;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr);
        if (p.kind === "sea") {
          g.addColorStop(0, `rgba(148, 238, 245, ${a})`);
          g.addColorStop(1, "rgba(112, 214, 224, 0)");
        } else {
          g.addColorStop(0, `rgba(255, 241, 201, ${a})`);
          g.addColorStop(1, "rgba(212, 175, 110, 0)");
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawMenuCompass(ctx, cx, cy, radius, colors) {
      ctx.save();
      ctx.translate(cx, cy);

      // Ambient halo
      const halo = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius * 1.9);
      halo.addColorStop(0, "rgba(212, 175, 110, 0.24)");
      halo.addColorStop(0.55, "rgba(112, 214, 224, 0.08)");
      halo.addColorStop(1, "rgba(7, 16, 31, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Double brass bezel
      ctx.strokeStyle = colors.brassMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = colors.brass;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Slowly rotating ticks and 8-point nautical star
      ctx.save();
      ctx.rotate(ringAngle);
      for (let i = 0; i < 64; i += 1) {
        const a = (i * Math.PI * 2) / 64;
        const isCardinal = i % 16 === 0;
        const isMajor = i % 4 === 0;
        const inner = isCardinal ? radius - 16 : isMajor ? radius - 11 : radius - 6;
        ctx.strokeStyle = isCardinal
          ? colors.brassBright
          : isMajor
          ? colors.brass
          : "rgba(212, 175, 110, 0.34)";
        ctx.lineWidth = isCardinal ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
        ctx.stroke();
      }

      const drawPoint = (angle, len, hw, light, dark) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(hw, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = light;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-hw, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.restore();
      };

      for (let i = 0; i < 4; i += 1) {
        drawPoint(
          Math.PI / 4 + i * (Math.PI / 2),
          radius * 0.6,
          radius * 0.12,
          "rgba(212, 175, 110, 0.62)",
          "rgba(127, 95, 46, 0.72)"
        );
      }
      for (let i = 0; i < 4; i += 1) {
        drawPoint(
          i * (Math.PI / 2),
          radius * 0.84,
          radius * 0.16,
          i === 0 ? colors.ivory : colors.brassBright,
          i === 0 ? colors.brass : colors.brassDark
        );
      }
      ctx.restore();

      // Upright cardinal labels
      ctx.fillStyle = colors.brassBright;
      ctx.font = "700 13px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("N", 0, -radius - 26);
      ctx.fillText("S", 0, radius + 26);
      ctx.fillText("E", radius + 26, 0);
      ctx.fillText("W", -radius - 26, 0);

      // Oscillating needle
      ctx.save();
      ctx.rotate(needleAngle);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.74);
      ctx.lineTo(5.5, 0);
      ctx.lineTo(-5.5, 0);
      ctx.closePath();
      ctx.fillStyle = "#e06d53";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, radius * 0.52);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fillStyle = colors.ivory;
      ctx.fill();
      ctx.restore();

      // Pivot jewel
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = colors.brassDark;
      ctx.fill();
      ctx.strokeStyle = colors.brassBright;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = colors.ivory;
      ctx.fill();

      ctx.restore();
    }

    function drawLogo(ctx, config) {
      const cx = config.logicalWidth / 2;
      const { colors } = config;
      const y = 352;

      ctx.save();
      const grad = ctx.createLinearGradient(cx - 230, y - 28, cx + 230, y + 28);
      grad.addColorStop(0, colors.brass);
      grad.addColorStop(0.5, colors.brassBright);
      grad.addColorStop(1, colors.brass);

      ctx.shadowColor = "rgba(212, 175, 110, 0.32)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = grad;
      ctx.font = "700 46px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("COMPASS ABACUS", cx, y);

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
      ctx.font = "500 12px system-ui, -apple-system, sans-serif";
      ctx.fillText("CHART YOUR COURSE  ·  MASTER THE BEADS", cx, y + 36);
      ctx.restore();
    }

    function findTarget(x, y) {
      if (hitTestCircle(x, y, soundCircle)) return "sound";
      for (const btn of buttons) {
        if (!btn.disabled && hitTestRect(x, y, btn)) {
          return btn.id;
        }
      }
      return null;
    }

    return {
      onEnter({ config, state }) {
        sceneTime = 0;
        hoveredId = null;
        pressedId = null;
        particles = createParticles(40, config.logicalWidth, config.logicalHeight);
        buildLayout(config, state);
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

      onPointerUp(x, y, { scenes, sound }) {
        const released = findTarget(x, y);
        const activated = released && released === pressedId ? released : null;
        pressedId = null;
        if (!activated) return;

        if (activated === "sound") {
          if (sound) sound.toggle();
          return;
        }

        if (activated === "play") {
          if (sound) sound.playConfirm();
          scenes.switchTo("levels", {}, { duration: 0.4 });
          return;
        }

        if (activated === "continue") {
          if (sound) sound.playConfirm();
          scenes.switchTo("game", { mode: "continue" }, { duration: 0.4 });
          return;
        }

        if (activated === "instructions") {
          if (sound) sound.playClick();
          scenes.switchTo("instructions", {}, { duration: 0.35 });
          return;
        }

        if (activated === "settings") {
          if (sound) sound.playClick();
          scenes.switchTo("settings", {}, { duration: 0.35 });
        }
      },

      update(dt, { config, state }) {
        sceneTime += dt;
        ringAngle = (ringAngle + dt * 0.16) % (Math.PI * 2);
        needleAngle =
          Math.sin(sceneTime * 1.05) * 0.14 + Math.sin(sceneTime * 0.38) * 0.06;

        // Refresh button subtitle if save state changes
        const hasSave = Boolean(state.get("savedVoyage"));
        const continueBtn = buttons.find((b) => b.id === "continue");
        if (continueBtn) {
          continueBtn.disabled = !hasSave;
          continueBtn.subtitle = hasSave
            ? `Resume Stage ${state.get("savedVoyage").level || 1}`
            : "No saved voyage";
        }

        if (state.get("particlesEnabled", true)) {
          const w = config.logicalWidth;
          const h = config.logicalHeight;
          particles.forEach((p) => {
            p.x += (p.vx + Math.sin(sceneTime * 0.55 + p.phase) * 7) * dt;
            p.y += p.vy * dt;
            if (p.y < -12) {
              p.y = h + 12;
              p.x = Math.random() * w;
            }
            if (p.x < -12) p.x = w + 12;
            if (p.x > w + 12) p.x = -12;
          });
        }
      },

      render(ctx, { config, engine, state, env }) {
        const { colors, logicalWidth, logicalHeight } = config;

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
          engine.beginLogicalSpace();
          drawBackgroundChart(ctx, config);
          if (state.get("particlesEnabled", true)) {
            drawParticles(ctx);
          }
        }

        engine.beginLogicalSpace();
        drawChartBorder(ctx, logicalWidth, logicalHeight, colors);

        drawMenuCompass(ctx, logicalWidth / 2, 198, 92, colors);
        drawLogo(ctx, config);

        buttons.forEach((btn) => {
          drawNauticalButton(ctx, btn, colors, {
            hovered: hoveredId === btn.id,
            pressed: pressedId === btn.id,
          });
        });

        const soundOn = Boolean(state.get("soundEnabled", true));
        drawSoundButton(ctx, soundCircle, colors, {
          enabled: soundOn,
          hovered: hoveredId === "sound",
        });

        // Subtle label beneath sound button
        ctx.save();
        ctx.fillStyle = soundOn ? colors.brass : colors.textMuted;
        ctx.font = "500 11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          soundOn ? "SOUND ON" : "MUTED",
          soundCircle.cx,
          soundCircle.cy + soundCircle.r + 16
        );

        // Footer version hint
        ctx.fillStyle = "rgba(148, 163, 184, 0.52)";
        ctx.font = "400 11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(
          "PRESS M TO TOGGLE SOUND",
          logicalWidth / 2,
          logicalHeight - 44
        );
        ctx.restore();

        engine.beginScreenSpace();
        drawVignette(ctx, engine.viewport.cssWidth, engine.viewport.cssHeight);
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createMenuScene = createMenuScene;
})();
