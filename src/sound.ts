/*
 * Tiny synthesized sounds (Web Audio): no audio files to download.
 * The AudioContext is created on the first tap, as browsers require.
 */

let ctx: AudioContext | null = null;
let enabled = true;
let suspendedForAd = false;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

/** Silences the game while an ad plays (ad networks require it). */
export function setAdPlaying(playing: boolean) {
  suspendedForAd = playing;
}

function audio(): AudioContext | null {
  if (!enabled || suspendedForAd) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function note(freq: number, start: number, duration: number, volume = 0.08, type: OscillatorType = 'sine') {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

/** Pitch rises with how much of the board is already gold. */
export function playTap(goldShare: number) {
  note(SCALE[Math.min(SCALE.length - 1, Math.floor(goldShare * SCALE.length))], 0, 0.16, 0.07, 'triangle');
}

export function playUndo() {
  note(392, 0, 0.12, 0.05, 'sine');
}

export function playWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, i * 0.09, 0.35, 0.08, 'triangle'));
}

export function playHint() {
  note(880, 0, 0.1, 0.05);
  note(1174.66, 0.08, 0.18, 0.05);
}

export function vibrate(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported (iOS Safari) */
  }
}
