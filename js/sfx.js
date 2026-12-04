let audioCtx;
let muted = false;
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  return muted;
}
async function tone(frequency, end, duration) {
  if (muted || !window.AudioContext) return;
  audioCtx ??= new AudioContext();
  if (audioCtx.state === 'suspended') {
    try { await audioCtx.resume(); } catch { return; }
  }
  if (muted) return;
  const oscillator = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const now = audioCtx.currentTime;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain).connect(audioCtx.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}
export const sfx = {
  click: () => tone(480, 360, 0.055),
  error: () => tone(180, 85, 0.18),
  success: () => tone(420, 840, 0.24)
};
