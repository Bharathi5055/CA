/**
 * Lightweight reactive state manager for Compass Abacus.
 */
(() => {
  "use strict";

  class StateManager {
    constructor(initialState = {}) {
      this._initialState = Object.freeze({ ...initialState });
      this._state = { ...initialState };
      this._listeners = new Map();
      this._globalListeners = new Set();
    }

    get(key, fallback = undefined) {
      return Object.prototype.hasOwnProperty.call(this._state, key)
        ? this._state[key]
        : fallback;
    }

    set(key, value) {
      const prev = this._state[key];
      if (Object.is(prev, value)) return false;

      this._state[key] = value;
      this._emit(key, value, prev);
      return true;
    }

    update(patch = {}) {
      let changed = false;
      Object.entries(patch).forEach(([key, value]) => {
        if (this.set(key, value)) {
          changed = true;
        }
      });
      return changed;
    }

    reset() {
      const previousSnapshot = { ...this._state };
      this._state = { ...this._initialState };
      const keys = new Set([
        ...Object.keys(previousSnapshot),
        ...Object.keys(this._state),
      ]);
      keys.forEach((key) => {
        if (!Object.is(previousSnapshot[key], this._state[key])) {
          this._emit(key, this._state[key], previousSnapshot[key]);
        }
      });
    }

    getSnapshot() {
      return { ...this._state };
    }

    subscribe(keyOrListener, listener) {
      if (typeof keyOrListener === "function") {
        this._globalListeners.add(keyOrListener);
        return () => this._globalListeners.delete(keyOrListener);
      }

      if (!this._listeners.has(keyOrListener)) {
        this._listeners.set(keyOrListener, new Set());
      }
      const bucket = this._listeners.get(keyOrListener);
      bucket.add(listener);
      return () => {
        bucket.delete(listener);
        if (bucket.size === 0) {
          this._listeners.delete(keyOrListener);
        }
      };
    }

    _emit(key, value, prev) {
      const bucket = this._listeners.get(key);
      if (bucket) {
        bucket.forEach((fn) => fn(value, prev, key));
      }
      this._globalListeners.forEach((fn) => fn(key, value, prev));
    }
  }

  window.StateManager = StateManager;
})();
