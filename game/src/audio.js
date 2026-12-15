// Tiny WebAudio synth: swap whoosh, strike thock, heal chime, victory
// arpeggio. No audio files, nothing loaded over the network.

import { G } from './state.js';

let ctx = null;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  if (!G.sound) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => tone(330, 0.09, 'sine', 0.05, 440),
  swap: () => { tone(880, 0.16, 'sine', 0.07, 220); tone(220, 0.16, 'sine', 0.05, 880); },
  strike: () => tone(140, 0.14, 'square', 0.07, 70),
  hurt: () => tone(200, 0.12, 'sawtooth', 0.05, 110),
  heal: () => { tone(523, 0.12, 'sine', 0.06); setTimeout(() => tone(784, 0.16, 'sine', 0.06), 90); },
  down: () => tone(392, 0.3, 'triangle', 0.08, 98),
  victory: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 130)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'triangle', 0.08), i * 160)),
};
