/**
 * Animated nautical opening & loading scene for Compass Abacus.
 * Features procedural ocean charts, rhumb lines, rotating brass compass rose,
 * glowing drifting particles, game title reveal, and live loading progress.
 */
(() => {
  "use strict";

  const STAGE_LABELS = Object.freeze({
    calibration: "Calibrating compass rose…",
    charts: "Unrolling ocean charts…",
    geometry: "Aligning abacus geometry…",
    palette: "Polishing brass & ivory…",
    atmosphere: "Lighting lantern particles…",
  });

  function createParticles(count, width, height) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      const isSea = Math.random() < 0.32;
      list.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 18,
        vy: -8 - Math.random() * 22,
        radius: 1.2 + Math.random() * 3.2,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.4 + Math.random() * 2.6,
        alpha: 0.25 + Math.random() * 0.55,
        kind: isSea ? "sea" : "gold",
      });
    }
    return list;
  }

  function drawIslandContour(ctx, points, scale, offsetX, offsetY, colors) {
    const trace = (s) => {
      ctx.beginPath();
      points.forEach(([px, py], idx) => {
        const x = offsetX + px * s;
        const y = offsetY + py * s;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    };

    // Outer bathymetric contour rings
    ctx.save();
    ctx.strokeStyle = "rgba(112, 214, 224, 0.08)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    trace(scale * 1.22);
    ctx.stroke();

    ctx.strokeStyle = "rgba(212, 175, 110, 0.09)";
    trace(scale * 1.1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Landmass fill + crisp cartographic shoreline
    ctx.fillStyle = colors.landFill;
    ctx.strokeStyle = colors.landOutline;
    ctx.lineWidth = 1.5;
    trace(scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function createLoadingScene() {
    let targetProgress = 0;
    let displayProgress = 0;
    let statusText = "Preparing voyage…";
    let sceneTime = 0;
    let ringAngle = 0;
    let needleAngle = 0;
    let completed = false;
    let holdTimer = 0;
    let particles = [];

    // Stylized archipelago shapes drawn in logical coordinates
    const islands = [
      {
        ox: 145,
        oy: 185,
        scale: 1.0,
        driftX: 8,
        driftY: 4,
        points: [
          [-75, -20],
          [-55, -55],
          [-15, -62],
          [28, -44],
          [60, -18],
          [78, 12],
          [55, 42],
          [12, 54],
          [-32, 46],
          [-68, 22],
        ],
      },
      {
        ox: 1035,
        oy: 165,
        scale: 0.92,
        driftX: -7,
        driftY: 5,
        points: [
          [-80, 10],
          [-52, -38],
          [-8, -56],
          [42, -48],
          [74, -14],
          [64, 30],
          [28, 52],
          [-18, 40],
          [-56, 48],
        ],
      },
      {
        ox: 185,
        oy: 560,
        scale: 0.85,
        driftX: 6,
        driftY: -5,
        points: [
          [-90, -8],
          [-58, -42],
          [-6, -34],
          [38, -52],
          [82, -20],
          [74, 22],
          [30, 44],
          [-26, 36],
          [-72, 24],
        ],
      },
      {
        ox: 1020,
        oy: 545,
        scale: 1.05,
        driftX: -6,
        driftY: -4,
        points: [
          [-72, -16],
          [-36, -54],
          [14, -46],
          [58, -26],
          [84, 8],
          [54, 44],
          [10, 38],
          [-28, 52],
          [-68, 24],
        ],
      },
    ];

    function drawOceanBackground(ctx, width, height, colors) {
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        Math.min(width, height) * 0.05,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      grad.addColorStop(0, colors.oceanGlow);
      grad.addColorStop(0.52, colors.oceanMid);
      grad.addColorStop(1, colors.oceanDeep);

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    function drawNauticalChart(ctx, config) {
      const { logicalWidth, logicalHeight, colors } = config;
      const driftX = Math.sin(sceneTime * 0.16) * 8;
      const driftY = Math.cos(sceneTime * 0.12) * 5;

      ctx.save();

      // Subtle latitude & longitude graticule lines
      ctx.strokeStyle = colors.chartLine;
      ctx.lineWidth = 1;
      for (let x = 80; x < logicalWidth; x += 130) {
        ctx.beginPath();
        ctx.moveTo(x + driftX * 0.35, 0);
        ctx.lineTo(x + driftX * 0.35, logicalHeight);
        ctx.stroke();
      }
      for (let y = 60; y < logicalHeight; y += 120) {
        ctx.beginPath();
        ctx.moveTo(0, y + driftY * 0.35);
        ctx.lineTo(logicalWidth, y + driftY * 0.35);
        ctx.stroke();
      }

      // Radiating rhumb lines from compass center and a subtle secondary rose
      const roseOrigins = [
        { x: logicalWidth / 2, y: logicalHeight / 2 - 72, spokes: 16, alpha: 0.12 },
        { x: 260, y: 260, spokes: 8, alpha: 0.06 },
        { x: 960, y: 455, spokes: 8, alpha: 0.06 },
      ];
      roseOrigins.forEach((rose) => {
        ctx.save();
        ctx.strokeStyle = `rgba(212, 175, 110, ${rose.alpha})`;
        ctx.lineWidth = 1;
        for (let i = 0; i < rose.spokes; i += 1) {
          const angle = (i * Math.PI * 2) / rose.spokes;
          ctx.beginPath();
          ctx.moveTo(rose.x, rose.y);
          ctx.lineTo(
            rose.x + Math.cos(angle) * 1400,
            rose.y + Math.sin(angle) * 1400
          );
          ctx.stroke();
        }
        ctx.restore();
      });

      // Procedural islands & bathymetric rings
      islands.forEach((island) => {
        drawIslandContour(
          ctx,
          island.points,
          island.scale,
          island.ox + Math.sin(sceneTime * 0.22) * island.driftX,
          island.oy + Math.cos(sceneTime * 0.18) * island.driftY,
          colors
        );
      });

      // Cartographic border frame with corner flourishes
      const m = 22;
      ctx.strokeStyle = colors.frameBorder;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(m, m, logicalWidth - m * 2, logicalHeight - m * 2);

      ctx.strokeStyle = "rgba(212, 175, 110, 0.2)";
      ctx.lineWidth = 1;
      ctx.strokeRect(m + 8, m + 8, logicalWidth - (m + 8) * 2, logicalHeight - (m + 8) * 2);

      // Subtle dashed compass latitude circle
      ctx.save();
      ctx.strokeStyle = "rgba(212, 175, 110, 0.16)";
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(logicalWidth / 2, logicalHeight / 2 - 72, 235, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.restore();
    }

    function drawCompassRose(ctx, cx, cy, radius, colors, reveal) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(reveal, reveal);

      // Ambient warm halo behind compass
      const halo = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, radius * 1.6);
      halo.addColorStop(0, "rgba(212, 175, 110, 0.24)");
      halo.addColorStop(0.55, "rgba(112, 214, 224, 0.08)");
      halo.addColorStop(1, "rgba(11, 24, 44, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Outer bezel rings
      ctx.strokeStyle = colors.brassMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = colors.brass;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating progress arc on the outer bezel
      const startAngle = -Math.PI / 2;
      ctx.strokeStyle = colors.brassBright;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        radius + 14,
        startAngle,
        startAngle + Math.PI * 2 * displayProgress
      );
      ctx.stroke();

      // Degree ticks rotating slowly with ringAngle
      ctx.save();
      ctx.rotate(ringAngle);
      for (let i = 0; i < 72; i += 1) {
        const a = (i * Math.PI * 2) / 72;
        const isCardinal = i % 18 === 0;
        const isMajor = i % 6 === 0;
        const inner = isCardinal ? radius - 18 : isMajor ? radius - 12 : radius - 7;
        ctx.strokeStyle = isCardinal
          ? colors.brassBright
          : isMajor
          ? colors.brass
          : "rgba(212, 175, 110, 0.35)";
        ctx.lineWidth = isCardinal ? 2.4 : isMajor ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
        ctx.stroke();
      }

      // 8-point nautical star (secondary intercardinal points first)
      const drawPoint = (angle, outerLen, halfWidth, lightColor, darkColor) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, -outerLen);
        ctx.lineTo(halfWidth, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = lightColor;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -outerLen);
        ctx.lineTo(-halfWidth, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = darkColor;
        ctx.fill();
        ctx.restore();
      };

      for (let i = 0; i < 4; i += 1) {
        drawPoint(
          Math.PI / 4 + i * (Math.PI / 2),
          radius * 0.62,
          radius * 0.12,
          "rgba(212, 175, 110, 0.65)",
          "rgba(127, 95, 46, 0.72)"
        );
      }

      for (let i = 0; i < 4; i += 1) {
        drawPoint(
          i * (Math.PI / 2),
          radius * 0.86,
          radius * 0.16,
          i === 0 ? colors.ivory : colors.brassBright,
          i === 0 ? colors.brass : colors.brassDark
        );
      }
      ctx.restore();

      // Cardinal letters upright outside the ring
      const cardinals = [
        { label: "N", angle: -Math.PI / 2 },
        { label: "E", angle: 0 },
        { label: "S", angle: Math.PI / 2 },
        { label: "W", angle: Math.PI },
      ];
      ctx.fillStyle = colors.brassBright;
      ctx.font = "700 15px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cardinals.forEach((c) => {
        const lx = Math.cos(c.angle) * (radius + 32);
        const ly = Math.sin(c.angle) * (radius + 32);
        ctx.fillText(c.label, lx, ly);
      });

      // Gently oscillating magnetic needle
      ctx.save();
      ctx.rotate(needleAngle);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.78);
      ctx.lineTo(6, 0);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fillStyle = "#e06d53";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, radius * 0.56);
      ctx.lineTo(5, 0);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fillStyle = colors.ivory;
      ctx.fill();
      ctx.restore();

      // Center brass pivot jewel
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fillStyle = colors.brassDark;
      ctx.fill();
      ctx.strokeStyle = colors.brassBright;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = colors.ivory;
      ctx.fill();

      ctx.restore();
    }

    function drawParticles(ctx) {
      ctx.save();
      particles.forEach((p) => {
        const twinkle =
          0.55 + 0.45 * Math.sin(sceneTime * p.twinkleSpeed + p.phase);
        const alpha = p.alpha * twinkle;
        const glowRadius = p.radius * 4.5;

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
        if (p.kind === "sea") {
          g.addColorStop(0, `rgba(148, 238, 245, ${alpha})`);
          g.addColorStop(0.35, `rgba(112, 214, 224, ${alpha * 0.45})`);
          g.addColorStop(1, "rgba(112, 214, 224, 0)");
        } else {
          g.addColorStop(0, `rgba(255, 241, 201, ${alpha})`);
          g.addColorStop(0.35, `rgba(212, 175, 110, ${alpha * 0.48})`);
          g.addColorStop(1, "rgba(212, 175, 110, 0)");
        }

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    function drawTitleAndProgress(ctx, config, titleAlpha, titleOffsetY) {
      const { logicalWidth, logicalHeight, colors } = config;
      const cx = logicalWidth / 2;
      const titleY = logicalHeight / 2 + 128 + titleOffsetY;

      ctx.save();
      ctx.globalAlpha = titleAlpha;

      // Brass metallic gradient title
      const titleGrad = ctx.createLinearGradient(cx - 210, titleY - 26, cx + 210, titleY + 26);
      titleGrad.addColorStop(0, colors.brass);
      titleGrad.addColorStop(0.5, colors.brassBright);
      titleGrad.addColorStop(1, colors.brass);

      ctx.shadowColor = "rgba(212, 175, 110, 0.35)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = titleGrad;
      ctx.font = "700 44px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("COMPASS ABACUS", cx, titleY);

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
      ctx.font = "500 13px system-ui, -apple-system, sans-serif";
      ctx.fillText(
        "NAVIGATING THE MATHEMATICS OF THE SEAS",
        cx,
        titleY + 36
      );

      // Sleek progress bar
      const barW = 380;
      const barH = 8;
      const barX = cx - barW / 2;
      const barY = titleY + 68;
      const fillW = Math.max(0, barW * displayProgress);

      ctx.fillStyle = "rgba(7, 16, 31, 0.8)";
      ctx.strokeStyle = colors.brassMuted;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 4);
      ctx.fill();
      ctx.stroke();

      if (fillW > 2) {
        const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
        barGrad.addColorStop(0, colors.brassDark);
        barGrad.addColorStop(0.65, colors.brass);
        barGrad.addColorStop(1, colors.brassBright);

        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(barX, barY, fillW, barH, 4);
        ctx.fill();

        // Glowing spark at the leading edge of progress bar
        const sparkX = barX + fillW;
        const sparkY = barY + barH / 2;
        const spark = ctx.createRadialGradient(sparkX, sparkY, 0, sparkX, sparkY, 18);
        spark.addColorStop(0, "rgba(255, 246, 214, 0.95)");
        spark.addColorStop(0.4, "rgba(212, 175, 110, 0.45)");
        spark.addColorStop(1, "rgba(212, 175, 110, 0)");
        ctx.fillStyle = spark;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic status line and percentage
      const pct = Math.round(displayProgress * 100);
      ctx.fillStyle = colors.textMuted;
      ctx.font = "400 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillText(statusText, barX, barY + 26);

      ctx.fillStyle = colors.brassBright;
      ctx.textAlign = "right";
      ctx.fillText(`${pct}%`, barX + barW, barY + 26);

      ctx.restore();
    }

    function drawVignette(ctx, width, height) {
      const vg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.34,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      vg.addColorStop(0, "rgba(7, 16, 31, 0)");
      vg.addColorStop(1, "rgba(4, 10, 20, 0.58)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, width, height);
    }

    return {
      onEnter({ config, state, utils }) {
        targetProgress = 0;
        displayProgress = 0;
        statusText = "Preparing voyage…";
        sceneTime = 0;
        ringAngle = 0;
        needleAngle = 0;
        completed = false;
        holdTimer = 0;
        particles = createParticles(48, config.logicalWidth, config.logicalHeight);
        state.update({ loadingProgress: 0, assetsLoaded: false });

        // Staged startup manifest powering the live loading progress bar.
        const manifest = [
          { key: "calibration", load: () => utils.delay(380).then(() => true) },
          { key: "charts", load: () => utils.delay(820).then(() => true) },
          { key: "geometry", load: () => utils.delay(1280).then(() => true) },
          { key: "palette", load: () => utils.delay(1680).then(() => true) },
          { key: "atmosphere", load: () => utils.delay(2050).then(() => true) },
        ];

        utils
          .preloadAssets(manifest, (progress, _done, _total, currentKey) => {
            targetProgress = progress;
            state.set("loadingProgress", progress);
            if (currentKey && STAGE_LABELS[currentKey]) {
              statusText = STAGE_LABELS[currentKey];
            } else if (progress >= 1) {
              statusText = "Chart ready — setting sail…";
            }
          })
          .then((assets) => {
            state.update({ assets, assetsLoaded: true });
            targetProgress = 1;
            statusText = "Chart ready — setting sail…";
          });
      },

      update(dt, { config, scenes, utils }) {
        sceneTime += dt;
        ringAngle = (ringAngle + dt * 0.24) % (Math.PI * 2);
        needleAngle =
          Math.sin(sceneTime * 1.15) * 0.18 + Math.sin(sceneTime * 0.43) * 0.08;

        displayProgress = utils.lerp(
          displayProgress,
          targetProgress,
          utils.clamp(dt * 4.2, 0, 1)
        );

        const w = config.logicalWidth;
        const h = config.logicalHeight;
        particles.forEach((p) => {
          p.x += (p.vx + Math.sin(sceneTime * 0.6 + p.phase) * 8) * dt;
          p.y += p.vy * dt;
          if (p.y < -12) {
            p.y = h + 12;
            p.x = Math.random() * w;
          }
          if (p.x < -12) p.x = w + 12;
          if (p.x > w + 12) p.x = -12;
        });

        if (targetProgress >= 1 && displayProgress > 0.985) {
          displayProgress = 1;
          holdTimer += dt;
          if (!completed && holdTimer >= 0.55) {
            completed = true;
            const nextScene = scenes.has("menu") ? "menu" : "ready";
            scenes.switchTo(nextScene, {}, { duration: 0.55 });
          }
        }
      },

      render(ctx, { config, engine, utils }) {
        const { logicalWidth, logicalHeight, colors } = config;
        const cx = logicalWidth / 2;
        const cy = logicalHeight / 2 - 72;

        // Full-bleed ocean backdrop
        engine.beginScreenSpace();
        drawOceanBackground(
          ctx,
          engine.viewport.cssWidth,
          engine.viewport.cssHeight,
          colors
        );

        // Logical coordinate stage: charts, compass, particles, title & bar
        engine.beginLogicalSpace();
        drawNauticalChart(ctx, config);
        drawParticles(ctx);

        const compassReveal = utils.easing.easeOutBack(
          utils.clamp(sceneTime / 0.85, 0, 1)
        );
        drawCompassRose(ctx, cx, cy, 118, colors, compassReveal);

        const titleT = utils.clamp((sceneTime - 0.18) / 0.7, 0, 1);
        const titleEased = utils.easing.easeOutCubic(titleT);
        drawTitleAndProgress(
          ctx,
          config,
          titleEased,
          (1 - titleEased) * 20
        );

        // Screen-space vignette framing
        engine.beginScreenSpace();
        drawVignette(ctx, engine.viewport.cssWidth, engine.viewport.cssHeight);
      },
    };
  }

  window.CompassScenes = window.CompassScenes || {};
  window.CompassScenes.createLoadingScene = createLoadingScene;
})();
