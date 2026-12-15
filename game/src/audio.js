// Twin Lanterns — tiny WebAudio soundscape.
//
// Everything is synthesised: soft pentatonic chimes for a find, a low wooden
// knock for a miss, a paper-and-bamboo rustle for hints, and a slow pad that
// breathes underneath the scenes. No audio files, no network. The context is
// created lazily on the first user gesture so browsers never block us, and
// the whole module degrades to silence when WebAudio is unavailable.

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.padNodes = null;
    this.findStep = 0;
  }

  // Call from any pointer/key handler. Safe to call repeatedly.
  wake() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    const gentle = this.ctx.createBiquadFilter();
    gentle.type = "lowpass";
    gentle.frequency.value = 5200;
    this.master.connect(gentle).connect(this.ctx.destination);
    this.startPad();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, t + 0.15);
    }
  }

  // A slow two-oscillator pad a fifth apart, swelling on an LFO. Quiet enough
  // to sit under concentration, warm enough to feel like lantern light.
  startPad() {
    if (!this.ctx || this.padNodes) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.028;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.012;
    lfo.connect(lfoDepth).connect(gain.gain);
    const voices = [196.0, 293.66, 392.0].map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = i * 3 - 3;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    gain.connect(this.master);
    lfo.start();
    this.padNodes = { gain, lfo, voices };
  }

  tone(freq, { type = "sine", peak = 0.16, attack = 0.008, decay = 0.5, delay = 0 } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + attack + decay + 0.05);
  }

  noiseBurst({ peak = 0.08, seconds = 0.18, cutoff = 900, delay = 0 } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = cutoff;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.value = peak;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  // Each find climbs one step of the scale, so a scene ends on a little tune.
  found() {
    const freq = PENTATONIC[Math.min(this.findStep, PENTATONIC.length - 1)];
    this.findStep += 1;
    this.tone(freq, { peak: 0.18, decay: 0.65 });
    this.tone(freq * 2, { peak: 0.05, decay: 0.35, delay: 0.02 });
    this.noiseBurst({ peak: 0.025, seconds: 0.1, cutoff: 3400 });
  }

  missed() {
    this.tone(146.83, { type: "triangle", peak: 0.14, decay: 0.22 });
    this.noiseBurst({ peak: 0.05, seconds: 0.09, cutoff: 420 });
  }

  hint() {
    this.noiseBurst({ peak: 0.06, seconds: 0.35, cutoff: 2100 });
    this.tone(1318.5, { peak: 0.07, decay: 0.5, delay: 0.05 });
  }

  sceneClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
      this.tone(freq, { peak: 0.15, decay: 0.9, delay: i * 0.11 }),
    );
    this.findStep = 0;
  }

  sceneFailed() {
    [392.0, 329.63, 261.63].forEach((freq, i) =>
      this.tone(freq, { type: "triangle", peak: 0.13, decay: 0.8, delay: i * 0.16 }),
    );
    this.findStep = 0;
  }

  tick() {
    this.tone(1567.98, { peak: 0.045, decay: 0.08 });
  }

  uiClick() {
    this.tone(880, { peak: 0.06, decay: 0.12 });
  }
}
