/**
 * Rendering engine for Compass Abacus.
 * Manages responsive DPR canvas sizing, coordinate transforms, and the
 * requestAnimationFrame delta-time loop.
 */
(() => {
  "use strict";

  class RenderEngine {
    constructor({ canvas, container, config, onUpdate, onRender, onResize }) {
      if (!canvas || !container) {
        throw new Error("RenderEngine requires canvas and container elements.");
      }

      this.canvas = canvas;
      this.container = container;
      this.config = config;
      this.ctx = canvas.getContext("2d");

      if (!this.ctx) {
        throw new Error("RenderEngine could not initialize 2D canvas context.");
      }

      this.onUpdate = onUpdate || null;
      this.onRender = onRender || null;
      this.onResize = onResize || null;

      this.viewport = {
        cssWidth: 0,
        cssHeight: 0,
        dpr: 1,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
      };

      this.running = false;
      this.paused = false;
      this.rafId = null;
      this.lastTimestamp = 0;
      this.elapsedTime = 0;
      this.deltaTime = 0;
      this.frameCount = 0;
      this.fps = 0;
      this._fpsAccumulator = 0;
      this._fpsFrames = 0;

      this._boundTick = this._tick.bind(this);
      this._boundResize = this.resize.bind(this);
      this._boundVisibility = this._handleVisibilityChange.bind(this);
      this._observer = null;

      this._bindEvents();
      this.resize();
    }

    _bindEvents() {
      if (typeof ResizeObserver === "function") {
        this._observer = new ResizeObserver(this._boundResize);
        this._observer.observe(this.container);
      } else {
        window.addEventListener("resize", this._boundResize);
      }
      document.addEventListener("visibilitychange", this._boundVisibility);
    }

    _handleVisibilityChange() {
      // Reset timestamp on tab focus to avoid a huge delta-time spike.
      if (!document.hidden) {
        this.lastTimestamp = performance.now();
      }
    }

    resize() {
      const rect = this.container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, this.config.maxDpr);
      const scaleX = width / this.config.logicalWidth;
      const scaleY = height / this.config.logicalHeight;
      const scale = Math.min(scaleX, scaleY);

      this.viewport.cssWidth = width;
      this.viewport.cssHeight = height;
      this.viewport.dpr = dpr;
      this.viewport.scale = scale;
      this.viewport.offsetX = (width - this.config.logicalWidth * scale) / 2;
      this.viewport.offsetY = (height - this.config.logicalHeight * scale) / 2;

      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;

      if (this.onResize) {
        this.onResize(this.viewport);
      }

      if (!this.running) {
        this.render();
      }
    }

    clear(color = this.config.colors.background) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.fillStyle = color;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    beginScreenSpace() {
      const { dpr } = this.viewport;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    beginLogicalSpace() {
      const { dpr, scale, offsetX, offsetY } = this.viewport;
      this.ctx.setTransform(
        dpr * scale,
        0,
        0,
        dpr * scale,
        dpr * offsetX,
        dpr * offsetY
      );
    }

    screenToLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      return {
        x: (x - this.viewport.offsetX) / this.viewport.scale,
        y: (y - this.viewport.offsetY) / this.viewport.scale,
      };
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.paused = false;
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this._boundTick);
    }

    stop() {
      this.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    pause() {
      this.paused = true;
    }

    resume() {
      if (!this.paused) return;
      this.paused = false;
      this.lastTimestamp = performance.now();
    }

    _tick(timestamp) {
      if (!this.running) return;

      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;

      const maxDt = this.config.maxDeltaTime || 0.05;
      const dt = Math.min(Math.max(rawDt, 0), maxDt);

      this._fpsAccumulator += rawDt;
      this._fpsFrames += 1;
      if (this._fpsAccumulator >= 0.5) {
        this.fps = Math.round(this._fpsFrames / this._fpsAccumulator);
        this._fpsAccumulator = 0;
        this._fpsFrames = 0;
      }

      if (!this.paused) {
        this.deltaTime = dt;
        this.elapsedTime += dt;
        this.frameCount += 1;

        if (this.onUpdate) {
          this.onUpdate(dt, this);
        }
      }

      this.render();
      this.rafId = requestAnimationFrame(this._boundTick);
    }

    render() {
      this.clear();
      if (this.onRender) {
        this.onRender(this.ctx, this);
      }
    }

    destroy() {
      this.stop();
      if (this._observer) {
        this._observer.disconnect();
        this._observer = null;
      } else {
        window.removeEventListener("resize", this._boundResize);
      }
      document.removeEventListener("visibilitychange", this._boundVisibility);
    }
  }

  window.RenderEngine = RenderEngine;
})();
