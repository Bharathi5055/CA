/**
 * Scene manager with lifecycle hooks and delta-time fade transitions.
 */
(() => {
  "use strict";

  const { clamp, easing } = window.CompassUtils;

  class SceneManager {
    constructor({ config, state, engine = null, sound = null, env = null }) {
      this.config = config;
      this.state = state;
      this.engine = engine;
      this.sound = sound;
      this.env = env;
      this.scenes = new Map();
      this.currentName = null;
      this.currentScene = null;
      this.transition = null;
    }

    attachEngine(engine) {
      this.engine = engine;
    }

    attachSound(sound) {
      this.sound = sound;
    }

    register(name, scene) {
      if (!name || typeof scene !== "object" || scene === null) {
        throw new Error(`Invalid scene registration for "${name}".`);
      }
      this.scenes.set(name, scene);
      return this;
    }

    has(name) {
      return this.scenes.has(name);
    }

    getContext() {
      return {
        config: this.config,
        state: this.state,
        engine: this.engine,
        sound: this.sound,
        env: this.env,
        scenes: this,
        utils: window.CompassUtils,
      };
    }

    handlePointerMove(x, y) {
      if (this.transition) return;
      if (
        this.currentScene &&
        typeof this.currentScene.onPointerMove === "function"
      ) {
        this.currentScene.onPointerMove(x, y, this.getContext());
      }
    }

    handlePointerDown(x, y) {
      if (this.transition) return;
      if (
        this.currentScene &&
        typeof this.currentScene.onPointerDown === "function"
      ) {
        this.currentScene.onPointerDown(x, y, this.getContext());
      }
    }

    handlePointerUp(x, y) {
      if (this.transition) return;
      if (
        this.currentScene &&
        typeof this.currentScene.onPointerUp === "function"
      ) {
        this.currentScene.onPointerUp(x, y, this.getContext());
      }
    }

    handleKeyDown(event) {
      if (
        this.currentScene &&
        typeof this.currentScene.onKeyDown === "function"
      ) {
        this.currentScene.onKeyDown(event, this.getContext());
      }
    }

    switchTo(name, params = {}, options = {}) {
      if (!this.scenes.has(name)) {
        throw new Error(`Scene "${name}" is not registered.`);
      }

      const duration =
        typeof options.duration === "number" ? options.duration : 0.35;

      // Immediate switch if no active scene or zero duration.
      if (!this.currentScene || duration <= 0) {
        this._activate(name, params);
        return;
      }

      this.transition = {
        targetName: name,
        params,
        phase: "out",
        elapsed: 0,
        halfDuration: duration / 2,
        alpha: 0,
      };
    }

    _activate(name, params = {}) {
      const ctx = this.getContext();
      if (this.currentScene && typeof this.currentScene.onExit === "function") {
        this.currentScene.onExit(ctx);
      }

      this.currentName = name;
      this.currentScene = this.scenes.get(name);
      this.state.set("activeScene", name);

      if (typeof this.currentScene.onEnter === "function") {
        this.currentScene.onEnter(ctx, params);
      }
    }

    onResize(viewport) {
      if (
        this.currentScene &&
        typeof this.currentScene.onResize === "function"
      ) {
        this.currentScene.onResize(viewport, this.getContext());
      }
    }

    update(dt) {
      const ctx = this.getContext();

      if (this.transition) {
        this.transition.elapsed += dt;
        const t = clamp(
          this.transition.elapsed / this.transition.halfDuration,
          0,
          1
        );
        const eased = easing.easeInOutCubic(t);

        if (this.transition.phase === "out") {
          this.transition.alpha = eased;
          if (t >= 1) {
            this._activate(this.transition.targetName, this.transition.params);
            this.transition.phase = "in";
            this.transition.elapsed = 0;
          }
        } else {
          this.transition.alpha = 1 - eased;
          if (t >= 1) {
            this.transition = null;
          }
        }
      }

      if (this.currentScene && typeof this.currentScene.update === "function") {
        this.currentScene.update(dt, ctx);
      }
    }

    render(canvasCtx, engine) {
      const ctx = this.getContext();

      if (this.currentScene && typeof this.currentScene.render === "function") {
        this.currentScene.render(canvasCtx, ctx);
      }

      if (this.transition && this.transition.alpha > 0.001) {
        engine.beginScreenSpace();
        canvasCtx.save();
        canvasCtx.fillStyle = this.config.colors.background;
        canvasCtx.globalAlpha = this.transition.alpha;
        canvasCtx.fillRect(
          0,
          0,
          engine.viewport.cssWidth,
          engine.viewport.cssHeight
        );
        canvasCtx.restore();
      }
    }
  }

  window.SceneManager = SceneManager;
})();
