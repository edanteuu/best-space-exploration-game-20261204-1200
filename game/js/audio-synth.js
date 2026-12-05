// audio-synth.js — every sound is synthesized in the browser: jump thrust,
// scan pings, discovery chimes, scoop hiss, rover wheels, ledger stamps.
// No audio files, no network — Web Audio oscillators and noise only.

let audioContext = null;
let muted = false;

export function ensureAudioContext() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function playTone(frequency, duration, type, gainValue, slideTo) {
  const ctx = ensureAudioContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function playNoiseBurst(duration, gainValue, filterFrequency) {
  const ctx = ensureAudioContext();
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFrequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export function playJumpThrust() {
  playNoiseBurst(0.7, 0.16, 900);
  playTone(90, 0.7, 'sawtooth', 0.05, 210);
}

export function playArrivalChime() {
  playTone(523, 0.22, 'sine', 0.12);
  setTimeout(() => playTone(784, 0.3, 'sine', 0.12), 110);
}

export function playScanPing() {
  playTone(1180, 0.5, 'sine', 0.1, 760);
  setTimeout(() => playTone(1560, 0.35, 'sine', 0.07), 240);
}

export function playDiscoveryStamp() {
  playTone(660, 0.16, 'triangle', 0.14);
  setTimeout(() => playTone(880, 0.2, 'triangle', 0.14), 90);
  setTimeout(() => playTone(1174, 0.34, 'triangle', 0.12), 190);
  playNoiseBurst(0.08, 0.08, 2600);
}

export function playScoopHiss() {
  playNoiseBurst(0.9, 0.1, 1600);
  playTone(240, 0.9, 'sine', 0.05, 330);
}

export function playRoverPickup() {
  playTone(740, 0.1, 'square', 0.05);
  setTimeout(() => playTone(990, 0.12, 'square', 0.05), 70);
}

export function playContractSeal() {
  playTone(440, 0.18, 'triangle', 0.13);
  setTimeout(() => playTone(554, 0.18, 'triangle', 0.13), 100);
  setTimeout(() => playTone(659, 0.3, 'triangle', 0.13), 200);
}

export function playWarningTone() {
  playTone(196, 0.25, 'sawtooth', 0.09);
  setTimeout(() => playTone(185, 0.3, 'sawtooth', 0.09), 180);
}

export function playClickTick() {
  playTone(900, 0.05, 'sine', 0.05);
}
