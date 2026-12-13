// Procedural Web Audio soundscape for Magic Crystal Ball & Tarot Divination

const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class MysticAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.muted = false;
    this.started = false;
    this._bowlTimer = null;
    this._lastChimeTs = 0;
    this._hoverScaleIdx = 0;
  }

  ensureStarted() {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;
    this.masterGain.connect(this.ctx.destination);

    this._startCosmicDrone();
    this.started = true;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.ensureStarted();
    this.setMuted(!this.muted);
    return this.muted;
  }

  _startCosmicDrone() {
    const ctx = this.ctx;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.0001;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    lp.Q.value = 1.6;

    // Gentle LFO breathing on drone brightness
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    // Warm deep mystic fifths (D2, A2, D3 slight detune)
    const freqs = [
      { f: 73.42, type: 'sine', gain: 0.22 },
      { f: 110.0, type: 'triangle', gain: 0.1 },
      { f: 147.15, type: 'sine', gain: 0.07 },
      { f: 220.4, type: 'sine', gain: 0.04 },
    ];

    freqs.forEach(({ f, type, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f;
      g.gain.value = gain;
      osc.connect(g);
      g.connect(lp);
      osc.start();
    });

    lp.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);
    this.ambientGain.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 2.4);

    // Occasional ethereal singing-bowl harmonic shimmer
    const scheduleBowl = () => {
      this._bowlTimer = window.setTimeout(() => {
        if (!this.muted && this.ctx && this.ctx.state === 'running') {
          const note = [293.66, 329.63, 440.0, 523.25][Math.floor(Math.random() * 4)];
          this._playSingingBowl(note, 0.045, 5.2);
        }
        scheduleBowl();
      }, 6500 + Math.random() * 6500);
    };
    scheduleBowl();
  }

  _playSingingBowl(freq, peak = 0.08, duration = 3.5) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2.004;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  playSwirlShimmer(intensity = 0.6, progress = 0.5) {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastChimeTs < 115) return;
    this._lastChimeTs = nowMs;

    const now = this.ctx.currentTime;
    const baseIdx = Math.min(
      PENTATONIC_HZ.length - 1,
      Math.floor(progress * (PENTATONIC_HZ.length - 2)) + Math.floor(Math.random() * 2)
    );
    const freq = PENTATONIC_HZ[baseIdx] * (Math.random() > 0.5 ? 1.5 : 1.0);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.55);

    const vol = Math.min(0.085, 0.025 + intensity * 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  playAwaken() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;

    // Sweeping mystical Lydian arpeggio + deep singing bowl bloom
    this._playSingingBowl(146.83, 0.16, 4.8);
    const notes = [293.66, 369.99, 440.0, 554.37, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, idx) => {
      const start = this.ctx.currentTime + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.8);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 1.85);
    });
  }

  playCardHover() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const freq = PENTATONIC_HZ[this._hoverScaleIdx % PENTATONIC_HZ.length] * 1.5;
    this._hoverScaleIdx++;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.048, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  playCardDraw() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Telekinetic rising whoosh (filtered noise) + crisp golden chime
    const dur = 0.55;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + dur);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.exponentialRampToValueAtTime(0.11, now + 0.14);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now);

    this._playSingingBowl(587.33, 0.085, 1.5);
  }

  playCardReveal(profile = 'cosmic') {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    const chords = {
      solar: [293.66, 369.99, 440.0, 587.33, 739.99, 880.0],
      starlight: [329.63, 493.88, 659.25, 783.99, 987.77, 1318.5],
      lunar: [261.63, 311.13, 392.0, 493.88, 622.25],
      tide: [246.94, 293.66, 369.99, 440.0, 587.33],
      thunder: [146.83, 220.0, 277.18, 329.63, 440.0],
      eclipse: [196.0, 233.08, 293.66, 369.99, 440.0],
      clockwork: [293.66, 440.0, 587.33, 659.25, 880.0],
      alchemy: [261.63, 329.63, 415.3, 523.25, 659.25],
      harmony: [293.66, 369.99, 440.0, 554.37, 659.25],
      breeze: [329.63, 440.0, 493.88, 659.25, 880.0],
      bloom: [261.63, 329.63, 392.0, 493.88, 587.33],
      cosmic: [220.0, 329.63, 440.0, 554.37, 659.25, 880.0],
    };

    const notes = chords[profile] || chords.cosmic;

    // Deep ceremonial bell foundation
    this._playSingingBowl(notes[0] * 0.5, 0.16, 4.4);

    // Radiant chord shimmer
    notes.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = profile === 'thunder' ? 'sawtooth' : idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = profile === 'thunder' ? 1100 : 2800;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.075, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 2.65);
    });

    // Special dramatic thunder crack for The Tower
    if (profile === 'thunder') {
      const dur = 0.9;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.8);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(750, now);
      lp.frequency.exponentialRampToValueAtTime(95, now + dur);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.masterGain);
      src.start(now);
    }

    // Special crystalline clockwork ticks for Wheel of Fortune
    if (profile === 'clockwork') {
      for (let k = 0; k < 6; k++) {
        const t = now + 0.08 + k * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 1174.66 + k * 95;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.055, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.16);
      }
    }
  }

  // Tactile optical glass ping when touching/rippling the crystal surface
  playCrystalRipple(pitchNorm = 0.5) {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const baseFreq = 660 + Math.max(0, Math.min(1, pitchNorm)) * 520;

    [1, 2.01, 3.03].forEach((mult, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * mult, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * mult * 1.015, now + 0.9);

      const peak = idx === 0 ? 0.07 : idx === 1 ? 0.032 : 0.014;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15 - idx * 0.2);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  // Deep resonant crystal starburst pulse when releasing charge on the orb
  playStarburst() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._playSingingBowl(146.83, 0.2, 4.6);
    this._playSingingBowl(293.66, 0.12, 3.8);

    const sparkleNotes = [587.33, 739.99, 880.0, 1174.66, 1318.5, 1760.0];
    sparkleNotes.forEach((f, idx) => {
      const t = now + idx * 0.04;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.065, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.45);
    });
  }

  // Luminous ascending comet chime for Wish Meteor Infusion
  playWishMeteor() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.065, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }

  // Sparkling cascading celesta waterfall for Full-Sky Meteor Shower
  playMeteorShower() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._playSingingBowl(220.0, 0.12, 4.5);

    for (let i = 0; i < 12; i++) {
      const t = now + i * 0.14 + Math.random() * 0.05;
      const f = PENTATONIC_HZ[(i * 2 + 3) % PENTATONIC_HZ.length] * 2;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.045, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.0);
    }
  }

  // Delicate tiny sparkle when plotting constellation brush stars
  playConstellationStar() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastChimeTs < 95) return;
    this._lastChimeTs = nowMs;

    const now = this.ctx.currentTime;
    const f = PENTATONIC_HZ[Math.floor(Math.random() * PENTATONIC_HZ.length)] * 2;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.032, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  playPosterCapture() {
    this.ensureStarted();
    if (!this.ctx || this.muted) return;
    this._playSingingBowl(587.33, 0.09, 1.8);
    this._playSingingBowl(880.0, 0.065, 2.2);
  }
}
