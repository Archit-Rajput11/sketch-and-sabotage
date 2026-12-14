let audioCtx: AudioContext | null = null;
let muted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(next: boolean): void {
  muted = next;
}

export function unlockAudio(): void {
  if (muted) return;
  getAudioContext();
}

/**
 * Soft rising bubble pop when a player or bot joins the room.
 */
export function playJoinPop(): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(360, now);
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.085);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * Cheerful rising arpeggio chime when someone guesses the secret word.
 */
export function playCorrectChime(): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.25);
  });
}

/**
 * Low bass thud + glitch sweep when a sabotage triggers.
 */
export function playSabotageGlitch(): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Low bass thud
  const bassOsc = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bassOsc.type = 'sine';
  bassOsc.frequency.setValueAtTime(145, now);
  bassOsc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
  bassGain.gain.setValueAtTime(0.24, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
  bassOsc.connect(bassGain);
  bassGain.connect(ctx.destination);
  bassOsc.start(now);
  bassOsc.stop(now + 0.28);

  // Glitchy square chirp
  const glitchOsc = ctx.createOscillator();
  const glitchGain = ctx.createGain();
  glitchOsc.type = 'sawtooth';
  glitchOsc.frequency.setValueAtTime(480, now + 0.02);
  glitchOsc.frequency.setValueAtTime(210, now + 0.07);
  glitchOsc.frequency.setValueAtTime(620, now + 0.11);
  glitchOsc.frequency.exponentialRampToValueAtTime(110, now + 0.22);

  glitchGain.gain.setValueAtTime(0.07, now + 0.02);
  glitchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

  glitchOsc.connect(glitchGain);
  glitchGain.connect(ctx.destination);
  glitchOsc.start(now + 0.02);
  glitchOsc.stop(now + 0.24);
}

/**
 * Urgent ticking pulse during the final 10 seconds of a drawing round.
 */
export function playUrgentTick(secondsLeft: number): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const isCritical = secondsLeft <= 3;
  osc.type = 'square';
  osc.frequency.setValueAtTime(isCritical ? 1120 : 880, now);
  osc.frequency.exponentialRampToValueAtTime(440, now + 0.035);

  gain.gain.setValueAtTime(isCritical ? 0.08 : 0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/**
 * Celebratory arcade fanfare chord progression on GAME_OVER podium.
 */
export function playPodiumFanfare(): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const melody = [
    { freq: 523.25, delay: 0, dur: 0.14 }, // C5
    { freq: 659.25, delay: 0.11, dur: 0.14 }, // E5
    { freq: 783.99, delay: 0.22, dur: 0.14 }, // G5
  ];

  for (const step of melody) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + step.delay;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(step.freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + step.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + step.dur + 0.02);
  }

  // Final triumph chord (C5 + E5 + G5 + C6)
  const chordStart = now + 0.34;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, chordStart);
    gain.gain.setValueAtTime(0.001, chordStart);
    gain.gain.linearRampToValueAtTime(0.08, chordStart + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, chordStart + 0.75);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(chordStart);
    osc.stop(chordStart + 0.78);
  });
}
