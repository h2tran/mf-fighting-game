// Ember Clash — synthesized sound effects.
// One clear job: WebAudio blips for hits, specials and announcements.
// Silent until the first user gesture; skipped entirely in shot mode.
export class AudioFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.enabled = false; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (e) { /* audio is best-effort */ }
  }

  _noise(dur, vol, low) {
    if (!this.enabled || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = low || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filt).connect(gain).connect(this.ctx.destination);
      src.start(t0);
    } catch (e) { /* audio is best-effort */ }
  }

  hit(heavy) {
    this._noise(heavy ? 0.16 : 0.08, heavy ? 0.5 : 0.3, heavy ? 900 : 1800);
    this._tone(heavy ? 160 : 240, 0.08, 'square', 0.12, 60);
  }

  block() {
    this._tone(620, 0.06, 'triangle', 0.15, 420);
  }

  special(big) {
    this._tone(big ? 90 : 220, big ? 0.5 : 0.3, 'sawtooth', 0.18, big ? 720 : 880);
    this._noise(0.25, 0.2, 2400);
  }

  fight() {
    this._tone(440, 0.12, 'square', 0.15);
    setTimeout(() => this._tone(660, 0.18, 'square', 0.15), 110);
  }

  ko() {
    this._tone(220, 0.5, 'sawtooth', 0.2, 55);
    this._noise(0.4, 0.3, 700);
  }
}
