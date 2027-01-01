// Small WebAudio synth: ambient underground drone plus all sound effects.
let ctx = null;
let master = null;
let muted = false;
let ambient = null;
let ambientNodes = [];
let spinTimer = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function unlock() {
  ensure();
}

export function setMuted(m) {
  muted = Boolean(m);
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03);
}

export function isMuted() {
  return muted;
}

function tone({ f = 220, f2 = null, d = 0.2, type = 'sine', g = 0.2, delay = 0, attack = 0.005 }) {
  const c = ensure();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const gain = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + d);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(g, t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(gain).connect(master);
  o.start(t0);
  o.stop(t0 + d + 0.05);
}

function noise({ d = 0.25, g = 0.3, freq = 1000, q = 0.8, type = 'lowpass', delay = 0, f2 = null }) {
  const c = ensure();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * d));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = type;
  filt.frequency.setValueAtTime(freq, t0);
  filt.Q.value = q;
  if (f2) filt.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + d);
  const gain = c.createGain();
  gain.gain.setValueAtTime(g, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  src.connect(filt).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + d + 0.05);
}

export const sfx = {
  click() {
    tone({ f: 640, f2: 320, d: 0.06, type: 'triangle', g: 0.12 });
  },
  step(alt = false) {
    noise({ d: 0.09, g: 0.11, freq: alt ? 260 : 200, f2: 90, type: 'lowpass' });
    tone({ f: alt ? 70 : 58, f2: 40, d: 0.09, type: 'sine', g: 0.12 });
  },
  card() {
    noise({ d: 0.08, g: 0.16, freq: 4200, q: 1.2, type: 'bandpass', f2: 1800 });
  },
  shuffle() {
    for (let i = 0; i < 9; i++) noise({ d: 0.06, g: 0.1, freq: 2600 + i * 180, q: 1, type: 'bandpass', delay: i * 0.05 });
  },
  chip() {
    tone({ f: 1450, f2: 900, d: 0.045, type: 'triangle', g: 0.1 });
    tone({ f: 2100, d: 0.03, type: 'sine', g: 0.06, delay: 0.02 });
  },
  gunshot() {
    noise({ d: 0.35, g: 0.75, freq: 2200, f2: 120, type: 'lowpass' });
    tone({ f: 130, f2: 36, d: 0.35, type: 'sawtooth', g: 0.4 });
    noise({ d: 0.5, g: 0.18, freq: 500, f2: 80, type: 'lowpass', delay: 0.04 });
  },
  sniper() {
    noise({ d: 0.55, g: 0.9, freq: 3200, f2: 100, type: 'lowpass' });
    tone({ f: 160, f2: 28, d: 0.5, type: 'sawtooth', g: 0.5 });
    noise({ d: 0.9, g: 0.2, freq: 900, f2: 70, type: 'lowpass', delay: 0.06 });
  },
  dry() {
    tone({ f: 1100, f2: 500, d: 0.05, type: 'square', g: 0.09 });
    tone({ f: 420, d: 0.04, type: 'triangle', g: 0.1, delay: 0.02 });
  },
  spin() {
    stopSpin();
    let n = 0;
    const tick = () => {
      n++;
      tone({ f: 1700 + (n % 5) * 60, f2: 900, d: 0.025, type: 'square', g: 0.04 });
      noise({ d: 0.02, g: 0.05, freq: 5000, q: 2, type: 'bandpass' });
    };
    spinTimer = setInterval(tick, 70);
    setTimeout(() => stopSpin(), 1600);
  },
  vault() {
    noise({ d: 2.4, g: 0.4, freq: 160, f2: 60, type: 'lowpass' });
    tone({ f: 55, f2: 34, d: 2.2, type: 'sawtooth', g: 0.22 });
    tone({ f: 190, f2: 120, d: 0.25, type: 'square', g: 0.1, delay: 1.9 });
    noise({ d: 0.2, g: 0.3, freq: 800, q: 2, type: 'bandpass', delay: 2.05 });
  },
  hit() {
    noise({ d: 0.16, g: 0.32, freq: 700, f2: 120, type: 'lowpass' });
    tone({ f: 180, f2: 60, d: 0.12, type: 'square', g: 0.14 });
  },
  pain() {
    tone({ f: 210, f2: 90, d: 0.4, type: 'sawtooth', g: 0.18 });
    noise({ d: 0.3, g: 0.14, freq: 300, f2: 100, type: 'lowpass' });
  },
  cut() {
    noise({ d: 0.14, g: 0.28, freq: 3200, f2: 600, q: 2, type: 'bandpass' });
    tone({ f: 140, f2: 70, d: 0.22, type: 'sawtooth', g: 0.18, delay: 0.03 });
  },
  reload() {
    noise({ d: 0.06, g: 0.2, freq: 2400, q: 2, type: 'bandpass' });
    tone({ f: 320, f2: 180, d: 0.08, type: 'square', g: 0.08, delay: 0.05 });
    noise({ d: 0.05, g: 0.24, freq: 1500, q: 2, type: 'bandpass', delay: 0.3 });
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ f, d: 0.28, type: 'triangle', g: 0.16, delay: i * 0.11 }));
  },
  lose() {
    [330, 262, 196, 131].forEach((f, i) => tone({ f, d: 0.35, type: 'sawtooth', g: 0.12, delay: i * 0.13 }));
  },
  build() {
    tone({ f: 90, f2: 180, d: 0.16, type: 'square', g: 0.16 });
    tone({ f: 440, d: 0.12, type: 'triangle', g: 0.12, delay: 0.12 });
    tone({ f: 660, d: 0.16, type: 'triangle', g: 0.12, delay: 0.22 });
  },
  heartbeat() {
    tone({ f: 62, f2: 42, d: 0.16, type: 'sine', g: 0.36 });
    tone({ f: 54, f2: 38, d: 0.18, type: 'sine', g: 0.28, delay: 0.2 });
  },
};

export function stopSpin() {
  if (spinTimer) {
    clearInterval(spinTimer);
    spinTimer = null;
  }
}

export function startAmbient() {
  const c = ensure();
  if (!c || ambient) return;
  ambient = c.createGain();
  ambient.gain.value = 0.0001;
  ambient.connect(master);
  ambient.gain.setTargetAtTime(0.5, c.currentTime + 0.2, 1.5);
  ambientNodes = [];

  // Low detuned drone pad
  [38, 57, 76.3, 114.5].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = i < 2 ? 'sawtooth' : 'sine';
    o.frequency.value = f;
    g.gain.value = i < 2 ? 0.055 : 0.035;
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 0.05 + i * 0.03;
    lg.gain.value = 0.02;
    lfo.connect(lg).connect(g.gain);
    o.connect(g).connect(ambient);
    o.start();
    lfo.start();
    ambientNodes.push(o, lfo);
  });

  // Distant air rumble
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filt = c.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 140;
  const g = c.createGain();
  g.gain.value = 0.28;
  src.connect(filt).connect(g).connect(ambient);
  src.start();
  ambientNodes.push(src);

  // Eerie high shimmer
  const o2 = c.createOscillator();
  const g2 = c.createGain();
  o2.type = 'sine';
  o2.frequency.value = 622;
  g2.gain.value = 0.008;
  const lfo2 = c.createOscillator();
  const lg2 = c.createGain();
  lfo2.frequency.value = 0.09;
  lg2.gain.value = 0.006;
  lfo2.connect(lg2).connect(g2.gain);
  o2.connect(g2).connect(ambient);
  o2.start();
  lfo2.start();
  ambientNodes.push(o2, lfo2);
}

export function stopAmbient() {
  if (ambient && ctx) {
    ambient.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
    const nodes = ambientNodes;
    ambientNodes = [];
    ambient = null;
    setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch {} }), 1200);
  }
}
