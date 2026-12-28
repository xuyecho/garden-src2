// Sunsprout Valley — tiny WebAudio synth: no audio files, every sound is an
// oscillator or a filtered noise burst built at runtime. Silent until the first
// user gesture creates the context, so headless screenshots stay quiet.

let ctx = null;
let master = null;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when, slideTo) {
  const c = ensureCtx();
  if (!c || !master) return;
  const t0 = c.currentTime + (when || 0);
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  const c = ensureCtx();
  if (!c || !master) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const gain = c.createGain();
  gain.gain.value = vol || 0.4;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
}

/** Play one named effect. Unknown names are ignored. */
export function playSfx(name) {
  if (typeof window === 'undefined') return;
  switch (name) {
    case 'plant':
      tone(392, 0.12, 'triangle', 0.5);
      tone(523, 0.14, 'triangle', 0.4, 0.07);
      break;
    case 'water':
      noiseBurst(0.28, 0.35, 900);
      tone(220, 0.2, 'sine', 0.25, 0, 140);
      break;
    case 'harvest':
      tone(523, 0.1, 'triangle', 0.5);
      tone(659, 0.1, 'triangle', 0.5, 0.08);
      tone(784, 0.18, 'triangle', 0.5, 0.16);
      break;
    case 'coin':
      tone(988, 0.09, 'square', 0.22);
      tone(1319, 0.16, 'square', 0.2, 0.07);
      break;
    case 'hoe':
      noiseBurst(0.12, 0.4, 500);
      break;
    case 'fertilizer':
      tone(330, 0.1, 'sine', 0.4);
      tone(440, 0.12, 'sine', 0.4, 0.06);
      tone(554, 0.16, 'sine', 0.4, 0.12);
      break;
    case 'day':
      tone(523, 0.15, 'triangle', 0.45);
      tone(659, 0.15, 'triangle', 0.45, 0.1);
      tone(784, 0.25, 'triangle', 0.45, 0.2);
      break;
    case 'over':
      tone(392, 0.3, 'triangle', 0.4);
      tone(330, 0.3, 'triangle', 0.4, 0.25);
      tone(262, 0.5, 'triangle', 0.4, 0.5);
      break;
    case 'error':
      tone(160, 0.15, 'square', 0.2);
      break;
    case 'click':
      tone(660, 0.05, 'square', 0.18);
      break;
    case 'start':
      tone(262, 0.12, 'triangle', 0.5);
      tone(392, 0.12, 'triangle', 0.5, 0.1);
      tone(523, 0.2, 'triangle', 0.5, 0.2);
      break;
    default:
      break;
  }
}

/** Resume the context after a user gesture (browsers start it suspended). */
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}
