/**
 * Synthesized Anime SFX Engine (Pure Web Audio API, muted by default).
 * Zero external audio files required; gracefully no-ops when muted or unavailable.
 */

class GundamSFX {
  constructor() {
    this.enabled = false;
    this.ctx = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ type = 'sine', freqStart = 440, freqEnd = 440, duration = 0.18, gain = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(effect) {
    if (!this.enabled) return;
    if (effect === 'beam') {
      this.playTone({ type: 'sawtooth', freqStart: 980, freqEnd: 240, duration: 0.24, gain: 0.07 });
      this.playTone({ type: 'triangle', freqStart: 1480, freqEnd: 420, duration: 0.16, gain: 0.05, delay: 0.04 });
    } else if (effect === 'saber') {
      this.playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 540, duration: 0.22, gain: 0.06 });
      this.playTone({ type: 'sine', freqStart: 440, freqEnd: 310, duration: 0.28, gain: 0.04, delay: 0.05 });
    } else if (effect === 'shield') {
      this.playTone({ type: 'sine', freqStart: 520, freqEnd: 780, duration: 0.22, gain: 0.06 });
      this.playTone({ type: 'triangle', freqStart: 780, freqEnd: 1040, duration: 0.18, gain: 0.04, delay: 0.06 });
    } else if (effect === 'overdrive') {
      this.playTone({ type: 'triangle', freqStart: 392, freqEnd: 587, duration: 0.16, gain: 0.06, delay: 0 });
      this.playTone({ type: 'triangle', freqStart: 587, freqEnd: 880, duration: 0.22, gain: 0.07, delay: 0.1 });
    } else if (effect === 'haro') {
      this.playTone({ type: 'sine', freqStart: 740, freqEnd: 988, duration: 0.11, gain: 0.06, delay: 0 });
      this.playTone({ type: 'sine', freqStart: 880, freqEnd: 1175, duration: 0.13, gain: 0.06, delay: 0.12 });
    } else if (effect === 'complete') {
      this.playTone({ type: 'triangle', freqStart: 523.25, freqEnd: 523.25, duration: 0.14, gain: 0.07, delay: 0 });
      this.playTone({ type: 'triangle', freqStart: 659.25, freqEnd: 659.25, duration: 0.14, gain: 0.07, delay: 0.14 });
      this.playTone({ type: 'triangle', freqStart: 783.99, freqEnd: 1046.5, duration: 0.28, gain: 0.08, delay: 0.28 });
    }
  }
}

window.GundamSFX = GundamSFX;
