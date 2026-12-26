/**
 * Interactive nautical Soroban Abacus component for Compass Abacus.
 * Supports multiple columns, brass rods, animated movable heaven/earth beads,
 * per-column number indicators, hover states, and target-value matching.
 */
(() => {
  "use strict";

  const PLACE_LABELS = ["1", "10", "100", "1K", "10K", "100K", "1M"];

  function drawRivet(ctx, x, y, r) {
    ctx.save();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.4, x, y, r);
    g.addColorStop(0, "#f6e1b2");
    g.addColorStop(0.65, "#b98e46");
    g.addColorStop(1, "#5c421c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  class NauticalAbacus {
    constructor({
      x = 230,
      y = 178,
      width = 740,
      height = 356,
      columns = 5,
      config,
    }) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.columns = columns;
      this.config = config;

      this.framePad = 24;
      this.beamY = y + 114;
      this.beamHeight = 16;

      this.beadW = 68;
      this.beadH = 32;
      this.beadGap = 5;

      this.hovered = null; // { col, type: 'upper'|'lower', index }
      this.targetValue = null;
      this.onChange = null;
      this.time = 0;

      this.rods = [];
      this._initRods();
    }

    _initRods() {
      const innerLeft = this.x + this.framePad + 28;
      const innerRight = this.x + this.width - this.framePad - 28;
      const span = innerRight - innerLeft;
      const step = this.columns > 1 ? span / (this.columns - 1) : 0;

      this.rods = [];
      for (let i = 0; i < this.columns; i += 1) {
        const rx = innerLeft + i * step;
        const placeIndex = this.columns - 1 - i;

        const upperRestY = this.y + this.framePad + 22;
        const upperActiveY = this.beamY - this.beadH / 2 - 4;

        const earthBottom = this.y + this.height - this.framePad - 10;
        const lowerPositions = (activeCount) => {
          const ys = [];
          for (let b = 0; b < 4; b += 1) {
            if (b < activeCount) {
              ys.push(
                this.beamY +
                  this.beamHeight +
                  this.beadH / 2 +
                  4 +
                  b * (this.beadH + this.beadGap)
              );
            } else {
              const fromBottom = 3 - b;
              ys.push(
                earthBottom -
                  this.beadH / 2 -
                  fromBottom * (this.beadH + this.beadGap)
              );
            }
          }
          return ys;
        };

        const initialLowerYs = lowerPositions(0);
        this.rods.push({
          index: i,
          x: rx,
          placeLabel: PLACE_LABELS[placeIndex] || `10^${placeIndex}`,
          placeValue: Math.pow(10, placeIndex),
          upperActive: false,
          upperY: upperRestY,
          upperTargetY: upperRestY,
          upperRestY,
          upperActiveY,
          lowerActiveCount: 0,
          lowerYs: initialLowerYs.slice(),
          lowerTargetYs: initialLowerYs.slice(),
          lowerPositions,
        });
      }
    }

    _syncRodTargets(rod) {
      rod.upperTargetY = rod.upperActive ? rod.upperActiveY : rod.upperRestY;
      rod.lowerTargetYs = rod.lowerPositions(rod.lowerActiveCount);
    }

    getColumnValue(colIndex) {
      const rod = this.rods[colIndex];
      if (!rod) return 0;
      return (rod.upperActive ? 5 : 0) + rod.lowerActiveCount;
    }

    getValue() {
      return this.rods.reduce(
        (sum, rod, idx) => sum + this.getColumnValue(idx) * rod.placeValue,
        0
      );
    }

    setValue(num) {
      const maxVal = Math.pow(10, this.columns) - 1;
      let remaining = Math.max(0, Math.min(maxVal, Math.floor(num)));

      for (let i = this.columns - 1; i >= 0; i -= 1) {
        const digit = remaining % 10;
        remaining = Math.floor(remaining / 10);
        const rod = this.rods[i];
        rod.upperActive = digit >= 5;
        rod.lowerActiveCount = digit % 5;
        this._syncRodTargets(rod);
      }

      if (this.onChange) {
        this.onChange(this.getValue());
      }
    }

    reset() {
      this.rods.forEach((rod) => {
        rod.upperActive = false;
        rod.lowerActiveCount = 0;
        this._syncRodTargets(rod);
      });
      if (this.onChange) {
        this.onChange(0);
      }
    }

    setTargetValue(val) {
      this.targetValue = typeof val === "number" ? val : null;
    }

    isTargetMatched() {
      return (
        this.targetValue !== null && this.getValue() === this.targetValue
      );
    }

    hitTest(px, py) {
      const halfW = this.beadW / 2 + 6;
      const halfH = this.beadH / 2 + 4;

      for (let c = 0; c < this.rods.length; c += 1) {
        const rod = this.rods[c];
        if (Math.abs(px - rod.x) <= halfW) {
          if (Math.abs(py - rod.upperY) <= halfH) {
            return { col: c, type: "upper", index: 0 };
          }
          for (let b = 0; b < 4; b += 1) {
            if (Math.abs(py - rod.lowerYs[b]) <= halfH) {
              return { col: c, type: "lower", index: b };
            }
          }
        }
      }
      return null;
    }

    handlePointerMove(px, py) {
      this.hovered = this.hitTest(px, py);
      return Boolean(this.hovered);
    }

    handlePointerClick(px, py, sound = null) {
      const hit = this.hitTest(px, py);
      if (!hit) return false;

      const rod = this.rods[hit.col];
      if (hit.type === "upper") {
        rod.upperActive = !rod.upperActive;
      } else {
        // Real Soroban sliding rule: clicking an inactive bead activates it and all above;
        // clicking an active bead deactivates it and all below.
        const isActive = hit.index < rod.lowerActiveCount;
        rod.lowerActiveCount = isActive ? hit.index : hit.index + 1;
      }

      this._syncRodTargets(rod);

      if (sound) {
        sound.playToggle(hit.type === "upper" ? rod.upperActive : rod.lowerActiveCount > 0);
      }

      if (this.onChange) {
        this.onChange(this.getValue());
      }
      return true;
    }

    update(dt) {
      this.time += dt;
      const speed = Math.min(1, dt * 16);

      this.rods.forEach((rod) => {
        rod.upperY += (rod.upperTargetY - rod.upperY) * speed;
        for (let b = 0; b < 4; b += 1) {
          rod.lowerYs[b] += (rod.lowerTargetYs[b] - rod.lowerYs[b]) * speed;
        }
      });
    }

    _drawBead(ctx, cx, cy, active, hovered, colors) {
      const w = this.beadW;
      const h = this.beadH;
      const hw = w / 2;
      const hh = h / 2;

      ctx.save();
      ctx.translate(cx, cy);

      if (hovered) {
        ctx.shadowColor = "rgba(244, 219, 164, 0.55)";
        ctx.shadowBlur = 14;
      } else if (active) {
        ctx.shadowColor = "rgba(112, 214, 224, 0.25)";
        ctx.shadowBlur = 8;
      }

      // Traditional hexagonal/biconical Soroban bead silhouette
      ctx.beginPath();
      ctx.moveTo(-hw + 12, -hh);
      ctx.lineTo(hw - 12, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw - 12, hh);
      ctx.lineTo(-hw + 12, hh);
      ctx.lineTo(-hw, 0);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      if (active) {
        grad.addColorStop(0, hovered ? "#fae8be" : "#f0d394");
        grad.addColorStop(0.46, "#c99746");
        grad.addColorStop(1, "#704d1f");
      } else {
        grad.addColorStop(0, hovered ? "#4f759b" : "#3a5a7c");
        grad.addColorStop(0.48, "#1f3754");
        grad.addColorStop(1, "#0d1c30");
      }

      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = hovered
        ? colors.ivory
        : active
        ? colors.brassBright
        : "rgba(212, 175, 110, 0.45)";
      ctx.lineWidth = hovered ? 2 : 1.3;
      ctx.stroke();

      // Specular ridge highlight
      ctx.strokeStyle = active
        ? "rgba(255, 248, 220, 0.48)"
        : "rgba(176, 224, 235, 0.26)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-hw + 15, -3);
      ctx.lineTo(hw - 15, -3);
      ctx.stroke();

      ctx.restore();
    }

    render(ctx) {
      const { colors } = this.config;
      const matched = this.isTargetMatched();
      const total = this.getValue();

      ctx.save();

      // Decorative left & right brass mooring handles
      const handleY = this.y + this.height / 2;
      [this.x - 10, this.x + this.width + 10].forEach((hx) => {
        ctx.strokeStyle = colors.brass;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(hx, handleY, 16, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Outer mahogany/teak frame drop shadow
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;

      const frameGrad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
      frameGrad.addColorStop(0, "#4a301e");
      frameGrad.addColorStop(0.5, "#2f1e13");
      frameGrad.addColorStop(1, "#1e120b");
      ctx.fillStyle = frameGrad;
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, 14);
      ctx.fill();
      ctx.restore();

      // Inner dark ocean slate recess
      const ix = this.x + this.framePad;
      const iy = this.y + this.framePad;
      const iw = this.width - this.framePad * 2;
      const ih = this.height - this.framePad * 2;
      ctx.fillStyle = "rgba(8, 19, 36, 0.94)";
      ctx.beginPath();
      ctx.roundRect(ix, iy, iw, ih, 8);
      ctx.fill();

      // Subtle engraved border around outer wooden frame
      ctx.strokeStyle = matched ? "#68d391" : colors.brass;
      ctx.lineWidth = matched ? 2.6 : 2;
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, 14);
      ctx.stroke();

      // Vertical brass rods
      this.rods.forEach((rod) => {
        const rodGrad = ctx.createLinearGradient(rod.x - 4, 0, rod.x + 4, 0);
        rodGrad.addColorStop(0, "#6c4e24");
        rodGrad.addColorStop(0.45, "#f0d394");
        rodGrad.addColorStop(1, "#5c411c");
        ctx.fillStyle = rodGrad;
        ctx.fillRect(rod.x - 3.5, iy, 7, ih);
      });

      // Horizontal reckoning beam with brass inlay
      const beamGrad = ctx.createLinearGradient(0, this.beamY, 0, this.beamY + this.beamHeight);
      beamGrad.addColorStop(0, "#5e3e27");
      beamGrad.addColorStop(0.5, "#332013");
      beamGrad.addColorStop(1, "#1e120a");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(this.x + 6, this.beamY, this.width - 12, this.beamHeight);

      ctx.strokeStyle = colors.brass;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(this.x + 12, this.beamY + 1);
      ctx.lineTo(this.x + this.width - 12, this.beamY + 1);
      ctx.moveTo(this.x + 12, this.beamY + this.beamHeight - 1);
      ctx.lineTo(this.x + this.width - 12, this.beamY + this.beamHeight - 1);
      ctx.stroke();

      // Ivory unit-marker dots along the reckoning beam
      this.rods.forEach((rod, idx) => {
        const placeIndex = this.columns - 1 - idx;
        const isMajor = placeIndex % 3 === 0;
        ctx.fillStyle = isMajor ? colors.ivory : "rgba(245, 235, 214, 0.52)";
        ctx.beginPath();
        ctx.arc(
          rod.x,
          this.beamY + this.beamHeight / 2,
          isMajor ? 3.8 : 2.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });

      // Draw all beads
      this.rods.forEach((rod, cIdx) => {
        const isUpperHovered =
          this.hovered &&
          this.hovered.col === cIdx &&
          this.hovered.type === "upper";
        this._drawBead(
          ctx,
          rod.x,
          rod.upperY,
          rod.upperActive,
          Boolean(isUpperHovered),
          colors
        );

        for (let b = 0; b < 4; b += 1) {
          const isLowerHovered =
            this.hovered &&
            this.hovered.col === cIdx &&
            this.hovered.type === "lower" &&
            this.hovered.index === b;
          const active = b < rod.lowerActiveCount;
          this._drawBead(
            ctx,
            rod.x,
            rod.lowerYs[b],
            active,
            Boolean(isLowerHovered),
            colors
          );
        }
      });

      // Decorative brass rivets at corners
      const rOff = 12;
      drawRivet(ctx, this.x + rOff, this.y + rOff, 4.5);
      drawRivet(ctx, this.x + this.width - rOff, this.y + rOff, 4.5);
      drawRivet(ctx, this.x + rOff, this.y + this.height - rOff, 4.5);
      drawRivet(ctx, this.x + this.width - rOff, this.y + this.height - rOff, 4.5);

      // Decorative mini compass medallion centered on top rail
      const medX = this.x + this.width / 2;
      const medY = this.y + this.framePad / 2;
      ctx.fillStyle = "#0e223d";
      ctx.strokeStyle = colors.brassBright;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(medX, medY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(medX, medY);
      ctx.rotate(this.time * 0.45);
      ctx.fillStyle = colors.brassBright;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(2.4, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-2.4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Per-column digit indicators & place-value labels below frame
      const readoutY = this.y + this.height + 24;
      this.rods.forEach((rod, idx) => {
        const digit = this.getColumnValue(idx);
        ctx.fillStyle = digit > 0 ? "rgba(212, 175, 110, 0.16)" : "rgba(9, 22, 41, 0.72)";
        ctx.strokeStyle = digit > 0 ? colors.brassBright : "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(rod.x - 24, readoutY - 14, 48, 28, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = digit > 0 ? colors.brassBright : colors.textMuted;
        ctx.font = "700 15px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(digit), rod.x, readoutY);

        ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
        ctx.font = "500 10px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText(rod.placeLabel, rod.x, readoutY + 24);
      });

      // Total readout pill centered above the abacus
      const totalText =
        this.targetValue !== null
          ? `VALUE: ${total}   /   TARGET: ${this.targetValue}`
          : `ABACUS VALUE: ${total}`;
      ctx.fillStyle = matched
        ? "rgba(104, 211, 145, 0.18)"
        : "rgba(9, 22, 41, 0.85)";
      ctx.strokeStyle = matched ? "#68d391" : colors.frameBorder;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(this.x + this.width / 2 - 175, this.y - 44, 350, 30, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = matched ? "#9ae6b4" : colors.brassBright;
      ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        matched ? `✓ ${totalText}` : totalText,
        this.x + this.width / 2,
        this.y - 29
      );

      ctx.restore();
    }
  }

  window.NauticalAbacus = NauticalAbacus;
})();
