// audio.js — tiny WebAudio synth: card snaps, hits, coins, a foghorn.
// No audio files, no network; starts only after a user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  card: () => { tone(620, 0.09, "triangle", 0.10, 260); },
  hit: () => { tone(150, 0.16, "square", 0.10, -80); tone(90, 0.2, "sine", 0.14, -40); },
  block: () => { tone(340, 0.12, "triangle", 0.10, -60); },
  hurt: () => { tone(210, 0.22, "sawtooth", 0.08, -110); },
  heal: () => { tone(523, 0.16, "sine", 0.10); setTimeout(() => tone(784, 0.22, "sine", 0.10), 90); },
  coin: () => { tone(988, 0.09, "square", 0.05); setTimeout(() => tone(1319, 0.16, "square", 0.05), 70); },
  potion: () => { tone(420, 0.2, "sine", 0.10, 380); },
  turn: () => { tone(392, 0.12, "triangle", 0.08); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.11), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.36, "triangle", 0.10), i * 170)),
  horn: () => { tone(98, 0.7, "sawtooth", 0.07); tone(147, 0.7, "sawtooth", 0.05); },
};
