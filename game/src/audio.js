// audio.js — all sound is synthesized with WebAudio, no audio files.
// One clear job: pickup, dash, shatter, hit, wave-clear and game-over sounds, plus mute.
import { CONFIG } from './config.js';

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch (e) {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
    tone(freq, dur, type, vol, when = 0, slideTo = 0) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol * CONFIG.masterVolume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, vol, filterFreq, when = 0) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t0 = ctx.currentTime + when;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol * CONFIG.masterVolume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
    },
    // Pickup chime: pitch rises with the combo multiplier.
    pickup(multiplier) {
      const base = 520 + Math.min(multiplier, 8) * 70;
      this.tone(base, 0.18, 'sine', 0.35);
      this.tone(base * 2, 0.12, 'sine', 0.12, 0.02);
    },
    dash() {
      this.noise(0.28, 0.4, 1200);
      this.tone(300, 0.25, 'sine', 0.12, 0, 900);
    },
    shatter() {
      this.tone(880, 0.1, 'square', 0.22, 0, 220);
      this.noise(0.15, 0.3, 2600);
    },
    hit() {
      this.tone(140, 0.35, 'sine', 0.5, 0, 55);
      this.noise(0.2, 0.25, 300);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.3, i * 0.09));
    },
    gameOver() {
      [392, 330, 262].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.3, i * 0.22));
    },
  };
  return audio;
}
