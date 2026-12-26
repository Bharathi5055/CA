/**
 * Animation, math, and asset loading utilities for Compass Abacus.
 */
(() => {
  "use strict";

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const lerp = (start, end, t) => start + (end - start) * t;

  const inverseLerp = (start, end, value) => {
    if (start === end) return 0;
    return (value - start) / (end - start);
  };

  const mapRange = (value, inMin, inMax, outMin, outMax) =>
    lerp(outMin, outMax, inverseLerp(inMin, inMax, value));

  const smoothstep = (edge0, edge1, x) => {
    const t = clamp(inverseLerp(edge0, edge1, x), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const degToRad = (deg) => (deg * Math.PI) / 180;
  const radToDeg = (rad) => (rad * 180) / Math.PI;

  const easing = Object.freeze({
    linear: (t) => t,
    easeInQuad: (t) => t * t,
    easeOutQuad: (t) => t * (2 - t),
    easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
    easeInCubic: (t) => t * t * t,
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInOutCubic: (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    easeOutBack: (t) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  });

  /**
   * Creates a lightweight delta-time driven tween.
   */
  function createTween({
    from = 0,
    to = 1,
    duration = 0.5,
    ease = easing.easeInOutCubic,
    onUpdate = null,
    onComplete = null,
  } = {}) {
    let elapsed = 0;
    let value = from;
    let done = duration <= 0;

    if (done) {
      value = to;
      if (onUpdate) onUpdate(value, 1);
      if (onComplete) onComplete(value);
    }

    return {
      get value() {
        return value;
      },
      get progress() {
        return duration <= 0 ? 1 : clamp(elapsed / duration, 0, 1);
      },
      get done() {
        return done;
      },
      reset() {
        elapsed = 0;
        value = from;
        done = duration <= 0;
      },
      update(dt) {
        if (done) return value;
        elapsed += dt;
        const t = clamp(elapsed / duration, 0, 1);
        const eased = ease(t);
        value = lerp(from, to, eased);
        if (onUpdate) onUpdate(value, t);
        if (t >= 1) {
          done = true;
          value = to;
          if (onComplete) onComplete(value);
        }
        return value;
      },
    };
  }

  /**
   * Asset loading helpers with progress callbacks.
   */
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  async function loadJSON(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load JSON (${response.status}): ${url}`);
    }
    return response.json();
  }

  /**
   * Runs a list of named async tasks (or asset descriptors) and reports
   * aggregate progress in [0, 1].
   *
   * Each entry can be:
   * - { key, load: () => Promise<any> }
   * - { key, type: 'image' | 'json', src: string }
   */
  async function preloadAssets(manifest = [], onProgress = null) {
    const total = manifest.length;
    const assets = {};

    if (total === 0) {
      if (onProgress) onProgress(1, 0, 0, null);
      return assets;
    }

    let completed = 0;
    const report = (currentKey) => {
      if (onProgress) {
        onProgress(completed / total, completed, total, currentKey);
      }
    };

    report(null);

    await Promise.all(
      manifest.map(async (item) => {
        let loader;
        if (typeof item.load === "function") {
          loader = item.load;
        } else if (item.type === "image") {
          loader = () => loadImage(item.src);
        } else if (item.type === "json") {
          loader = () => loadJSON(item.src);
        } else {
          throw new Error(`Unsupported asset entry: ${item.key}`);
        }

        const result = await loader();
        assets[item.key] = result;
        completed += 1;
        report(item.key);
      })
    );

    return assets;
  }

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  window.CompassUtils = Object.freeze({
    clamp,
    lerp,
    inverseLerp,
    mapRange,
    smoothstep,
    degToRad,
    radToDeg,
    easing,
    createTween,
    loadImage,
    loadJSON,
    preloadAssets,
    delay,
  });
})();
