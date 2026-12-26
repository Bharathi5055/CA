/**
 * Reusable nautical environment renderer for Compass Abacus.
 * Provides detailed ocean swells, navigation charts, coordinate labels,
 * coastal contours, and decorative interlocking brass machinery.
 */
(() => {
  "use strict";

  const ISLANDS = Object.freeze([
    {
      ox: 135,
      oy: 175,
      scale: 0.96,
      driftX: 7,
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
      ox: 1055,
      oy: 160,
      scale: 0.88,
      driftX: -6,
      driftY: 4,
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
      ox: 165,
      oy: 565,
      scale: 0.82,
      driftX: 6,
      driftY: -4,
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
      ox: 1040,
      oy: 560,
      scale: 0.95,
      driftX: -5,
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
  ]);

  function drawGear(ctx, cx, cy, outerR, teeth, angle, strokeColor, fillColor) {
    const innerR = outerR - 8;
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Inner spoke ring
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.66, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes
    for (let i = 0; i < 4; i += 1) {
      const sa = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * 10, Math.sin(sa) * 10);
      ctx.lineTo(Math.cos(sa) * innerR * 0.66, Math.sin(sa) * innerR * 0.66);
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawIslandContour(ctx, island, time, colors) {
    const ox = island.ox + Math.sin(time * 0.2) * island.driftX;
    const oy = island.oy + Math.cos(time * 0.16) * island.driftY;

    const trace = (scale) => {
      ctx.beginPath();
      island.points.forEach(([px, py], idx) => {
        const x = ox + px * scale;
        const y = oy + py * scale;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    };

    ctx.save();
    ctx.strokeStyle = "rgba(112, 214, 224, 0.08)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    trace(island.scale * 1.24);
    ctx.stroke();

    ctx.strokeStyle = "rgba(212, 175, 110, 0.09)";
    trace(island.scale * 1.11);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = colors.landFill;
    ctx.strokeStyle = colors.landOutline;
    ctx.lineWidth = 1.4;
    trace(island.scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  class NauticalEnvironment {
    constructor(config) {
      this.config = config;
      this.time = 0;
      this.particles = this._createParticles(46);
      this.mistBanks = this._createMistBanks(6);
    }

    _createParticles(count) {
      const { logicalWidth, logicalHeight } = this.config;
      const list = [];
      for (let i = 0; i < count; i += 1) {
        list.push({
          x: Math.random() * logicalWidth,
          y: Math.random() * logicalHeight,
          vx: (Math.random() - 0.5) * 16,
          vy: -7 - Math.random() * 18,
          radius: 1.1 + Math.random() * 2.8,
          phase: Math.random() * Math.PI * 2,
          speed: 1.1 + Math.random() * 2.4,
          alpha: 0.22 + Math.random() * 0.48,
          kind: Math.random() < 0.36 ? "sea" : "gold",
        });
      }
      return list;
    }

    _createMistBanks(count) {
      const { logicalWidth, logicalHeight } = this.config;
      const list = [];
      for (let i = 0; i < count; i += 1) {
        list.push({
          x: (i / count) * logicalWidth,
          y: logicalHeight * (0.58 + (i % 3) * 0.14),
          rx: 220 + (i % 3) * 95,
          ry: 46 + (i % 2) * 24,
          speed: 12 + (i % 3) * 7,
          alpha: 0.032 + (i % 2) * 0.018,
          phase: i * 1.1,
        });
      }
      return list;
    }

    update(dt) {
      this.time += dt;
      const { logicalWidth, logicalHeight } = this.config;

      this.particles.forEach((p) => {
        p.x += (p.vx + Math.sin(this.time * 0.5 + p.phase) * 8) * dt;
        p.y += p.vy * dt;
        if (p.y < -16) {
          p.y = logicalHeight + 16;
          p.x = Math.random() * logicalWidth;
        }
        if (p.x < -16) p.x = logicalWidth + 16;
        if (p.x > logicalWidth + 16) p.x = -16;
      });

      this.mistBanks.forEach((m) => {
        m.x += m.speed * dt;
        if (m.x - m.rx > logicalWidth + 80) {
          m.x = -m.rx - 80;
        }
      });
    }

    renderBackdrop(ctx, engine) {
      const { cssWidth, cssHeight } = engine.viewport;
      const { colors } = this.config;

      engine.beginScreenSpace();

      // Deep ocean radial gradient
      const grad = ctx.createRadialGradient(
        cssWidth * 0.5,
        cssHeight * 0.42,
        Math.min(cssWidth, cssHeight) * 0.05,
        cssWidth * 0.5,
        cssHeight * 0.5,
        Math.max(cssWidth, cssHeight) * 0.78
      );
      grad.addColorStop(0, colors.oceanGlow);
      grad.addColorStop(0.5, colors.oceanMid);
      grad.addColorStop(1, colors.oceanDeep);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      // Subtle animated ocean swell lines
      ctx.save();
      ctx.strokeStyle = "rgba(112, 214, 224, 0.055)";
      ctx.lineWidth = 1.4;
      const waveCount = 7;
      for (let i = 0; i < waveCount; i += 1) {
        const baseY = ((i + 0.5) / waveCount) * cssHeight;
        const amp = 8 + (i % 3) * 4;
        const phase = this.time * (0.45 + (i % 3) * 0.12) + i * 1.4;
        ctx.beginPath();
        for (let x = 0; x <= cssWidth + 32; x += 32) {
          const y = baseY + Math.sin(x * 0.0085 + phase) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    renderChart(ctx, engine, { showIslands = true, showMachinery = true } = {}) {
      const { logicalWidth, logicalHeight, colors } = this.config;
      const driftX = Math.sin(this.time * 0.14) * 5;
      const driftY = Math.cos(this.time * 0.11) * 3.5;

      engine.beginLogicalSpace();
      ctx.save();

      // Latitude / longitude graticule + coordinate labels
      ctx.strokeStyle = colors.chartLine;
      ctx.lineWidth = 1;
      const longs = ["060°W", "040°W", "020°W", "000°", "020°E", "040°E", "060°E", "080°E"];
      for (let i = 0; i < longs.length; i += 1) {
        const x = 90 + i * 146 + driftX * 0.35;
        ctx.beginPath();
        ctx.moveTo(x, 26);
        ctx.lineTo(x, logicalHeight - 26);
        ctx.stroke();

        ctx.fillStyle = "rgba(212, 175, 110, 0.24)";
        ctx.font = "400 10px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.fillText(longs[i], x, 42);
      }

      const lats = ["30°N", "20°N", "10°N", "00°", "10°S"];
      for (let i = 0; i < lats.length; i += 1) {
        const y = 105 + i * 130 + driftY * 0.35;
        ctx.beginPath();
        ctx.moveTo(26, y);
        ctx.lineTo(logicalWidth - 26, y);
        ctx.stroke();

        ctx.fillStyle = "rgba(212, 175, 110, 0.24)";
        ctx.font = "400 10px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "left";
        ctx.fillText(lats[i], 38, y - 5);
      }

      // Radiating rhumb lines from dual compass-rose points
      const roses = [
        { x: logicalWidth / 2, y: 205, spokes: 16, alpha: 0.085 },
        { x: 255, y: 310, spokes: 8, alpha: 0.045 },
        { x: 955, y: 450, spokes: 8, alpha: 0.045 },
      ];
      roses.forEach((rose) => {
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
      });

      if (showIslands) {
        ISLANDS.forEach((island) =>
          drawIslandContour(ctx, island, this.time, colors)
        );
      }

      // Decorative interlocking brass machinery in bottom corners
      if (showMachinery) {
        const stroke = "rgba(212, 175, 110, 0.22)";
        const fill = "rgba(18, 36, 62, 0.42)";
        // Bottom-left interlocking pair
        drawGear(ctx, 56, logicalHeight - 54, 48, 12, this.time * 0.14, stroke, fill);
        drawGear(
          ctx,
          122,
          logicalHeight - 94,
          30,
          9,
          -this.time * 0.186 + 0.35,
          stroke,
          fill
        );
        // Bottom-right interlocking pair
        drawGear(
          ctx,
          logicalWidth - 56,
          logicalHeight - 54,
          44,
          12,
          -this.time * 0.12,
          stroke,
          fill
        );
        drawGear(
          ctx,
          logicalWidth - 118,
          logicalHeight - 92,
          28,
          8,
          this.time * 0.18 + 0.2,
          stroke,
          fill
        );
      }

      // Subtle nautical distance scale bar at bottom-left inset
      const sbX = 165;
      const sbY = logicalHeight - 46;
      ctx.strokeStyle = "rgba(212, 175, 110, 0.36)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sbX, sbY);
      ctx.lineTo(sbX + 96, sbY);
      for (let i = 0; i <= 3; i += 1) {
        const tx = sbX + i * 32;
        ctx.moveTo(tx, sbY - 4);
        ctx.lineTo(tx, sbY + 4);
      }
      ctx.stroke();

      ctx.fillStyle = "rgba(212, 175, 110, 0.38)";
      ctx.font = "400 9px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.fillText("0    20   40   60 NM", sbX, sbY - 10);

      ctx.restore();
    }

    renderAtmosphere(ctx, engine, state, { lightBeam = true } = {}) {
      const { logicalWidth, logicalHeight } = this.config;
      const particlesEnabled = state
        ? Boolean(state.get("particlesEnabled", true))
        : true;

      engine.beginLogicalSpace();
      ctx.save();

      // 1. Slow sweeping lighthouse / lantern light beam
      if (lightBeam) {
        const beamAngle = this.time * 0.12;
        const originX = logicalWidth * 0.5;
        const originY = -60;
        const beamLen = logicalHeight * 1.35;
        const spread = 0.24;

        ctx.save();
        ctx.translate(originX, originY);
        ctx.rotate(Math.sin(beamAngle) * 0.55);

        const beamGrad = ctx.createLinearGradient(0, 0, 0, beamLen);
        beamGrad.addColorStop(0, "rgba(244, 219, 164, 0.11)");
        beamGrad.addColorStop(0.55, "rgba(112, 214, 224, 0.04)");
        beamGrad.addColorStop(1, "rgba(11, 24, 44, 0)");

        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-Math.sin(spread) * beamLen, Math.cos(spread) * beamLen);
        ctx.lineTo(Math.sin(spread) * beamLen, Math.cos(spread) * beamLen);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 2. Breathing ambient glow in the center of the chart
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 0.9);
      const glow = ctx.createRadialGradient(
        logicalWidth / 2,
        logicalHeight * 0.36,
        30,
        logicalWidth / 2,
        logicalHeight * 0.36,
        380 * pulse
      );
      glow.addColorStop(0, "rgba(244, 219, 164, 0.075)");
      glow.addColorStop(0.55, "rgba(112, 214, 224, 0.03)");
      glow.addColorStop(1, "rgba(7, 16, 31, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // 3. Drifting sea mist ribbons
      this.mistBanks.forEach((m) => {
        const bobY = m.y + Math.sin(this.time * 0.3 + m.phase) * 10;
        const mg = ctx.createRadialGradient(m.x, bobY, 0, m.x, bobY, m.rx);
        mg.addColorStop(0, `rgba(176, 224, 235, ${m.alpha})`);
        mg.addColorStop(0.6, `rgba(112, 214, 224, ${m.alpha * 0.45})`);
        mg.addColorStop(1, "rgba(112, 214, 224, 0)");

        ctx.save();
        ctx.translate(m.x, bobY);
        ctx.scale(1, m.ry / m.rx);
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 4. Floating lantern & bioluminescent particles
      if (particlesEnabled) {
        this.particles.forEach((p) => {
          const twinkle =
            0.48 + 0.52 * Math.sin(this.time * p.speed + p.phase);
          const a = p.alpha * twinkle;
          const gr = p.radius * 4.2;
          const pg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, gr);
          if (p.kind === "sea") {
            pg.addColorStop(0, `rgba(148, 238, 245, ${a})`);
            pg.addColorStop(0.4, `rgba(112, 214, 224, ${a * 0.38})`);
            pg.addColorStop(1, "rgba(112, 214, 224, 0)");
          } else {
            pg.addColorStop(0, `rgba(255, 242, 204, ${a})`);
            pg.addColorStop(0.4, `rgba(212, 175, 110, ${a * 0.42})`);
            pg.addColorStop(1, "rgba(212, 175, 110, 0)");
          }
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 5. Subtle specular corner lantern glints
      const glintAlpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(this.time * 1.6));
      const corners = [
        [22, 22],
        [logicalWidth - 22, 22],
        [22, logicalHeight - 22],
        [logicalWidth - 22, logicalHeight - 22],
      ];
      corners.forEach(([cx, cy]) => {
        const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 26);
        cg.addColorStop(0, `rgba(244, 219, 164, ${glintAlpha})`);
        cg.addColorStop(1, "rgba(244, 219, 164, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }
  }

  window.NauticalEnvironment = NauticalEnvironment;
})();
