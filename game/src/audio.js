// Procedural WebAudio sounds for Twin Lanterns — no audio files, everything
// is synthesised from oscillators and filtered noise on first interaction.

let ctx = null;
let muted = false;
let ambienceNodes = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function setMuted(value) {
  muted = value;
  if (muted) stopAmbience();
}

export function isMuted() {
  return muted;
}

// A bright two-note chime, rising with the player's combo.
export function foundChime(combo) {
  const base = 660 * Math.pow(2, Math.min(combo, 8) / 12);
  tone(base, 0.22, "sine", 0.16);
  tone(base * 1.5, 0.34, "sine", 0.13, null, 0.07);
  tone(base * 2, 0.4, "triangle", 0.06, null, 0.07);
}

// A soft low thud for a wrong click.
export function wrongThud() {
  tone(150, 0.22, "sine", 0.2, 82);
  tone(96, 0.3, "triangle", 0.12, 60, 0.02);
}

export function hintBell() {
  tone(1180, 0.5, "sine", 0.1);
  tone(1770, 0.42, "sine", 0.05, null, 0.03);
}

export function tickWarn() {
  tone(880, 0.09, "square", 0.045);
}

export function sceneFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, "triangle", 0.14, null, i * 0.11));
  tone(1319, 0.7, "sine", 0.1, null, 0.46);
}

export function loseFall() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.13, null, i * 0.14));
}

// Gentle night-market ambience: filtered noise swell plus occasional plucks.
export function startAmbience() {
  const ac = ensure();
  if (!ac || muted || ambienceNodes) return;
  const len = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = last * 3.2;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const amp = ac.createGain();
  amp.gain.value = 0.05;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(amp.gain);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
  lfo.start();
  const pluckTimer = setInterval(() => {
    if (muted || !ambienceNodes) return;
    const scale = [523, 587, 659, 784, 880];
    tone(scale[Math.floor(Math.random() * scale.length)], 0.9, "sine", 0.028);
  }, 3400);
  ambienceNodes = { src, lfo, amp, pluckTimer };
}

export function stopAmbience() {
  if (!ambienceNodes) return;
  clearInterval(ambienceNodes.pluckTimer);
  try {
    ambienceNodes.src.stop();
    ambienceNodes.lfo.stop();
  } catch {
    // already stopped
  }
  ambienceNodes = null;
}
