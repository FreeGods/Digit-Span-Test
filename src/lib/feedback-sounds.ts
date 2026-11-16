/** Short WebAudio jingles for answer feedback; no assets needed. */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(ac: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, vol = 0.18) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ac.currentTime + start;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Cheerful two-note rise. */
export function playCorrect() {
  const ac = audio();
  if (!ac) return;
  tone(ac, 523.25, 0, 0.15, "sine"); // C5
  tone(ac, 783.99, 0.12, 0.3, "sine"); // G5
}

/** Low descending buzz. */
export function playWrong() {
  const ac = audio();
  if (!ac) return;
  tone(ac, 220, 0, 0.25, "sawtooth", 0.08);
  tone(ac, 164.81, 0.15, 0.35, "sawtooth", 0.08);
}
