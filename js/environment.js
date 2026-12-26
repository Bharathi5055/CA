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
    }

    update(dt) {
      this.time += dt;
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
  }

  window.NauticalEnvironment = NauticalEnvironment;
})();
