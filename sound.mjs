// Soft synthesized sound effects. No audio files: everything is built with Web Audio.
let ctx = null;
let master = null;
let enabled = true;
let noiseBuffer = null;

export function setSound(on) { enabled = on; }

// Browsers only allow audio after a user gesture, so call this from key/click handlers.
export function unlockSound() {
  if (!enabled) return;
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = .3;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

const ready = () => enabled && ctx && ctx.state === 'running';

function tone(freq, duration, {type = 'sine', volume = .25, at = 0, slide = 0, attack = .01} = {}) {
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + duration + .05);
}

function hush(duration, {volume = .15, at = 0, frequency = 1200, q = .8, type = 'bandpass'} = {}) {
  const start = ctx.currentTime + at;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  source.connect(filter).connect(gain).connect(master);
  source.start(start, Math.random() * .5);
  source.stop(start + duration + .05);
}

const effects = {
  step() { hush(.07, {volume: .05, frequency: 700 + Math.random() * 500, q: 1.2}); },
  collect() { tone(880, .18, {type: 'triangle', volume: .18}); tone(1320, .3, {type: 'triangle', volume: .15, at: .08}); },
  chime() { tone(1175, .5, {volume: .12}); tone(1568, .6, {volume: .08, at: .05}); },
  solve() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .45, {type: 'triangle', volume: .16, at: i * .11})); },
  page() { hush(.12, {volume: .06, frequency: 3000, q: .5}); },
  giggle() { [740, 880, 784, 988, 880].forEach((f, i) => tone(f, .09, {type: 'square', volume: .05, at: i * .07, slide: 60})); },
  notice() { tone(520, .12, {type: 'square', volume: .06}); tone(780, .2, {type: 'square', volume: .06, at: .1}); },
  windup() { tone(300, .5, {type: 'sine', volume: .08, slide: 500}); },
  shard() { hush(.25, {volume: .1, frequency: 4500, q: 4}); tone(1800, .2, {type: 'sine', volume: .05, slide: -900}); },
  dash() { hush(.4, {volume: .12, frequency: 800, q: .6, type: 'lowpass'}); },
  flurry() { hush(.6, {volume: .14, frequency: 2500, q: .4}); },
  throw() { hush(.15, {volume: .08, frequency: 1600, q: 1}); },
  hit() { hush(.12, {volume: .2, frequency: 400, q: .7, type: 'lowpass'}); tone(330, .15, {type: 'square', volume: .05, slide: -150}); },
  hurt() { tone(392, .25, {type: 'triangle', volume: .16, slide: -120}); hush(.2, {volume: .14, frequency: 600, q: .5}); },
  block() { tone(660, .2, {type: 'square', volume: .07}); hush(.15, {volume: .12, frequency: 900}); },
  special() { [660, 990, 1320].forEach((f, i) => tone(f, .25, {type: 'triangle', volume: .1, at: i * .06})); },
  sulk() { tone(440, .5, {type: 'triangle', volume: .12, slide: -160}); tone(330, .6, {type: 'triangle', volume: .1, at: .35, slide: -100}); },
  steal() { [988, 880, 784, 659, 587].forEach((f, i) => tone(f, .1, {type: 'square', volume: .05, at: i * .06})); },
  munch() { [0, .18, .36, .6].forEach(at => hush(.08, {volume: .1, frequency: 500, q: 1, at})); },
  toss() { tone(500, .3, {type: 'sine', volume: .08, slide: 400}); },
  win() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, .5, {type: 'triangle', volume: .14, at: i * .1})); },
};

export function sfx(name) {
  if (!ready()) return;
  try { effects[name]?.(); } catch { /* audio is a nicety; never break the game */ }
}
