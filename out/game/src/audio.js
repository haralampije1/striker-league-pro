// Audio - Web Audio API synthesis for zero-asset sounds
let ctx = null;
let enabled = true;
const buffers = {};

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.3, sweep = null) {
  if (!enabled) return;
  const c = getCtx();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  if (sweep) {
    osc.frequency.exponentialRampToValueAtTime(sweep, c.currentTime + dur);
  }
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + dur);
}

function noise(dur, gain = 0.1, filterFreq = 2000) {
  if (!enabled) return;
  const c = getCtx();
  const bufSize = c.sampleRate * dur;
  const buffer = c.createBuffer(1, bufSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start();
  src.stop(c.currentTime + dur);
}

export const audio = {
  play(name) {
    if (!enabled) return;
    switch (name) {
      case 'kick': tone(180, 0.08, 'square', 0.4, 60); break;
      case 'pass': tone(320, 0.06, 'sine', 0.25); break;
      case 'whistle': tone(800, 0.15, 'sine', 0.3, 1600); break;
      case 'goal': tone(440, 0.1, 'square', 0.4, 880); setTimeout(() => tone(660, 0.15, 'square', 0.3), 80); break;
      case 'cheer': noise(0.8, 0.15, 1500); break;
      case 'select': tone(600, 0.04, 'sine', 0.2); break;
      case 'tackle': noise(0.05, 0.2, 800); break;
      case 'referee': tone(1000, 0.08, 'square', 0.3); break;
      case 'ambience': noise(10, 0.02, 300); break;
    }
  },
  setEnabled(v) { enabled = v; },
  get enabled() { return enabled; },
};