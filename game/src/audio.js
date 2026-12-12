// Tiny WebAudio synth: no audio files, every sound is generated.
// The context is created lazily on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.12, "triangle", 0.1, 760); },
  hit() { tone(180, 0.16, "sawtooth", 0.14, 70); tone(90, 0.2, "square", 0.07, 45); },
  block() { tone(300, 0.14, "triangle", 0.11, 210); },
  hurt() { tone(240, 0.22, "sawtooth", 0.13, 110); },
  draw() { tone(700, 0.07, "sine", 0.05, 980); },
  gold() { tone(1180, 0.1, "sine", 0.08); tone(1560, 0.16, "sine", 0.08, null, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, "triangle", 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "triangle", 0.11, null, i * 0.17)); },
  turn() { tone(440, 0.1, "sine", 0.06, 560); },
  pick() { tone(880, 0.12, "triangle", 0.09, 1174); },
};
