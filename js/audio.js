class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.motorOsc = null;
    this.motorGain = null;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    if (m) this.stopMotor();
  }

  playTone(freq, dur = 0.12, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  coin() {
    this.playTone(1320, 0.09, 'triangle', 0.18, 1760, 0);
    this.playTone(1980, 0.22, 'sine', 0.16, 2093, 0.06);
  }

  startMotor() {
    const ctx = this.ensure();
    if (!ctx || this.motorOsc) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, ctx.currentTime);
    g.gain.setValueAtTime(0.025, ctx.currentTime);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    this.motorOsc = osc;
    this.motorGain = g;
  }

  stopMotor() {
    if (this.motorOsc) {
      try {
        this.motorOsc.stop();
        this.motorOsc.disconnect();
      } catch (_) {}
      this.motorOsc = null;
      this.motorGain = null;
    }
  }

  drop() {
    this.playTone(420, 0.14, 'square', 0.09, 210, 0);
    this.playTone(260, 0.18, 'triangle', 0.08, 180, 0.07);
  }

  doubleTap() {
    this.playTone(880, 0.07, 'square', 0.12, 1320, 0);
    this.playTone(1320, 0.09, 'triangle', 0.12, 1560, 0.05);
  }

  grab() {
    this.playTone(320, 0.09, 'sawtooth', 0.11, 160, 0);
    this.playTone(540, 0.07, 'triangle', 0.09, 360, 0.05);
  }

  whoosh() {
    this.playTone(240, 0.18, 'sine', 0.1, 620, 0);
  }

  slip() {
    this.playTone(440, 0.16, 'triangle', 0.11, 200, 0);
  }

  bump(intensity = 0.5) {
    const vol = Math.min(0.14, 0.04 + intensity * 0.08);
    this.playTone(145 + Math.random() * 40, 0.07, 'sine', vol, 75, 0);
  }

  guaranteeReady() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone(f, 0.16, 'triangle', 0.14, null, i * 0.06));
  }

  win() {
    // Classic Taiwanese claw-machine infrared sensor beep-beep + celebratory fanfare
    this.playTone(1760, 0.07, 'square', 0.11, null, 0);
    this.playTone(1760, 0.07, 'square', 0.11, null, 0.10);
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const times = [0.22, 0.31, 0.40, 0.50, 0.64, 0.74, 0.86];
    melody.forEach((f, i) => this.playTone(f, 0.18, 'triangle', 0.17, null, times[i]));
  }

  squeak() {
    this.playTone(760, 0.08, 'sine', 0.15, 1280, 0);
    this.playTone(1240, 0.11, 'sine', 0.13, 860, 0.06);
  }

  restock() {
    this.playTone(330, 0.08, 'triangle', 0.1, 440, 0);
    this.playTone(440, 0.1, 'triangle', 0.1, 660, 0.07);
  }
}

export const audio = new ArcadeAudio();
