/**
 * Lightweight Web Audio synthesizer for UI & nautical feedback sounds.
 * No external audio assets required; respects browser autoplay policies.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "compass_abacus_sound_enabled";

  class SoundManager {
    constructor(state = null) {
      this.state = state;
      this.ctx = null;
      this.enabled = this._loadPreference();
      if (this.state) {
        this.state.set("soundEnabled", this.enabled);
      }
    }

    _loadPreference() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw === null ? true : raw === "true";
      } catch {
        return true;
      }
    }

    _savePreference() {
      try {
        localStorage.setItem(STORAGE_KEY, String(this.enabled));
      } catch {
        // Ignore storage restrictions
      }
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(value) {
      this.enabled = Boolean(value);
      this._savePreference();
      if (this.state) {
        this.state.set("soundEnabled", this.enabled);
      }
      if (this.enabled) {
        this.playToggle(true);
      }
      return this.enabled;
    }

    toggle() {
      return this.setEnabled(!this.enabled);
    }

    _tone({ freq = 440, endFreq = null, duration = 0.08, type = "sine", gain = 0.08 }) {
      if (!this.enabled) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.012);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playHover() {
      this._tone({ freq: 620, endFreq: 740, duration: 0.045, type: "triangle", gain: 0.03 });
    }

    playClick() {
      this._tone({ freq: 520, endFreq: 280, duration: 0.085, type: "triangle", gain: 0.075 });
    }

    playConfirm() {
      this._tone({ freq: 440, endFreq: 660, duration: 0.14, type: "sine", gain: 0.08 });
      setTimeout(() => {
        this._tone({ freq: 660, endFreq: 880, duration: 0.18, type: "sine", gain: 0.06 });
      }, 65);
    }

    playToggle(isOn) {
      this._tone({
        freq: isOn ? 460 : 520,
        endFreq: isOn ? 720 : 320,
        duration: 0.09,
        type: "sine",
        gain: 0.065,
      });
    }
  }

  window.SoundManager = SoundManager;
})();
