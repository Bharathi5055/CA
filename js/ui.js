/**
 * Reusable Canvas 2D nautical UI primitives and hit-testing helpers.
 */
(() => {
  "use strict";

  function hitTestRect(x, y, rect) {
    return (
      x >= rect.x &&
      x <= rect.x + rect.w &&
      y >= rect.y &&
      y <= rect.y + rect.h
    );
  }

  function hitTestCircle(x, y, circle) {
    const dx = x - circle.cx;
    const dy = y - circle.cy;
    return dx * dx + dy * dy <= circle.r * circle.r;
  }

  function drawOceanBackdrop(ctx, width, height, colors) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      Math.min(width, height) * 0.05,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    grad.addColorStop(0, colors.oceanGlow);
    grad.addColorStop(0.54, colors.oceanMid);
    grad.addColorStop(1, colors.oceanDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawVignette(ctx, width, height) {
    const vg = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    vg.addColorStop(0, "rgba(7, 16, 31, 0)");
    vg.addColorStop(1, "rgba(4, 10, 20, 0.58)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  function drawChartBorder(ctx, logicalWidth, logicalHeight, colors) {
    const m = 22;
    ctx.save();
    ctx.strokeStyle = colors.frameBorder;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(m, m, logicalWidth - m * 2, logicalHeight - m * 2);

    ctx.strokeStyle = "rgba(212, 175, 110, 0.2)";
    ctx.lineWidth = 1;
    ctx.strokeRect(
      m + 8,
      m + 8,
      logicalWidth - (m + 8) * 2,
      logicalHeight - (m + 8) * 2
    );

    // Decorative corner brackets
    const corner = 18;
    ctx.strokeStyle = colors.brassBright;
    ctx.lineWidth = 2;
    const corners = [
      [m, m, 1, 1],
      [logicalWidth - m, m, -1, 1],
      [m, logicalHeight - m, 1, -1],
      [logicalWidth - m, logicalHeight - m, -1, -1],
    ];
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * corner, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * corner);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawNauticalButton(ctx, btn, colors, { hovered = false, pressed = false } = {}) {
    const disabled = Boolean(btn.disabled);
    const primary = Boolean(btn.primary);
    const scale = disabled ? 1 : pressed ? 0.975 : hovered ? 1.03 : 1;
    const cx = btn.x + btn.w / 2;
    const cy = btn.y + btn.h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-btn.w / 2, -btn.h / 2);

    if (hovered && !disabled) {
      ctx.shadowColor = primary
        ? "rgba(244, 219, 164, 0.42)"
        : "rgba(212, 175, 110, 0.3)";
      ctx.shadowBlur = 18;
    }

    // Button background
    if (disabled) {
      ctx.fillStyle = "rgba(10, 20, 36, 0.55)";
    } else if (primary) {
      const grad = ctx.createLinearGradient(0, 0, 0, btn.h);
      grad.addColorStop(0, hovered ? "#f6e1b2" : "#e5c27f");
      grad.addColorStop(1, hovered ? "#c99b4f" : "#a97e38");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = hovered
        ? "rgba(21, 54, 89, 0.92)"
        : "rgba(9, 22, 41, 0.82)";
    }

    ctx.beginPath();
    ctx.roundRect(0, 0, btn.w, btn.h, 8);
    ctx.fill();

    // Inner rule & border
    ctx.shadowBlur = 0;
    ctx.strokeStyle = disabled
      ? "rgba(148, 163, 184, 0.25)"
      : primary
      ? colors.ivory
      : hovered
      ? colors.brassBright
      : colors.frameBorder;
    ctx.lineWidth = primary || hovered ? 1.8 : 1.3;
    ctx.stroke();

    // Subtle top accent line inside secondary buttons
    if (!primary && !disabled) {
      ctx.strokeStyle = hovered
        ? "rgba(244, 219, 164, 0.35)"
        : "rgba(212, 175, 110, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, 5);
      ctx.lineTo(btn.w - 12, 5);
      ctx.stroke();
    }

    // Label
    ctx.fillStyle = disabled
      ? "rgba(148, 163, 184, 0.48)"
      : primary
      ? "#0d1b2f"
      : hovered
      ? colors.ivory
      : colors.brassBright;
    ctx.font = primary
      ? "700 18px Georgia, 'Times New Roman', serif"
      : "600 15px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(btn.label, btn.w / 2, btn.subtitle ? btn.h / 2 - 7 : btn.h / 2 + 1);

    if (btn.subtitle) {
      ctx.fillStyle = disabled
        ? "rgba(148, 163, 184, 0.36)"
        : primary
        ? "rgba(13, 27, 47, 0.72)"
        : colors.textMuted;
      ctx.font = "400 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(btn.subtitle, btn.w / 2, btn.h / 2 + 12);
    }

    ctx.restore();
  }

  function drawSoundButton(ctx, circle, colors, { enabled = true, hovered = false } = {}) {
    ctx.save();
    ctx.translate(circle.cx, circle.cy);
    if (hovered) {
      ctx.scale(1.08, 1.08);
      ctx.shadowColor = "rgba(212, 175, 110, 0.35)";
      ctx.shadowBlur = 14;
    }

    ctx.fillStyle = hovered
      ? "rgba(21, 54, 89, 0.94)"
      : "rgba(9, 22, 41, 0.84)";
    ctx.strokeStyle = enabled ? colors.brassBright : colors.textMuted;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, circle.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Speaker icon
    ctx.fillStyle = enabled ? colors.brassBright : colors.textMuted;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-4, -4);
    ctx.lineTo(2, -9);
    ctx.lineTo(2, 9);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();

    if (enabled) {
      ctx.strokeStyle = colors.brassBright;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(3, 0, 5, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3, 0, 9.5, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#e06d53";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(5, -5);
      ctx.lineTo(12, 5);
      ctx.moveTo(12, -5);
      ctx.lineTo(5, 5);
      ctx.stroke();
    }

    ctx.restore();
  }

  window.CompassUI = Object.freeze({
    hitTestRect,
    hitTestCircle,
    drawOceanBackdrop,
    drawVignette,
    drawChartBorder,
    drawNauticalButton,
    drawSoundButton,
  });
})();
