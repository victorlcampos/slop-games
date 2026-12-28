// Procedural Web Audio soundscape: playful pizzicato holiday groove,
// ascending pentatonic chimes for positive reinforcement, warm wooden boing for
// non-punitive nudges, Max's cheerful bark, and the growing heartbeat finale.

import { createSound } from 'slopkit/sound';

// C major pentatonic notes for universally cheerful kid-friendly feedback.
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudio() {
  const sound = createSound({ game: 'plano-do-grinch', volume: 0.48 });
  let musicTimer = null;
  let musicStep = 0;
  let combo = 0;

  // Mischievous holiday pizzicato motif (bass + celesta sparkles).
  const BASS_MELODY = [
    196.0, 0, 233.08, 0, 246.94, 0, 261.63, 0,
    246.94, 0, 233.08, 0, 196.0, 174.61, 164.81, 0,
  ];
  const BELL_MELODY = [
    0, 783.99, 0, 932.33, 0, 987.77, 1046.5, 0,
    0, 987.77, 0, 932.33, 783.99, 0, 659.25, 0,
  ];

  function unlock() {
    sound.resume();
  }

  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!sound.on || !sound.ctx || sound.ctx.state !== 'running') return;
      const step = musicStep++ % BASS_MELODY.length;
      const bass = BASS_MELODY[step];
      const bell = BELL_MELODY[step];
      if (bass) {
        sound.tone(bass, 0.14, { type: 'triangle', gain: 0.065, slide: -8 });
      }
      if (bell) {
        sound.tone(bell, 0.22, { type: 'sine', gain: 0.032 });
      }
    }, 260);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function playSnap() {
    const freq = PENTATONIC[combo++ % PENTATONIC.length];
    sound.tone(freq, 0.16, { type: 'triangle', gain: 0.22 });
    sound.tone(freq * 1.5, 0.22, { type: 'sine', gain: 0.12, delay: 0.05 });
  }

  function playNudge() {
    // Warm, soft wooden boing — never harsh or punitive for toddlers!
    sound.tone(240, 0.14, { type: 'sine', gain: 0.18, slide: -60 });
    sound.tone(210, 0.16, { type: 'triangle', gain: 0.1, delay: 0.08, slide: 45 });
  }

  function playSlide() {
    sound.tone(330, 0.14, { type: 'sine', gain: 0.14, slide: 180 });
  }

  function playCreak() {
    sound.tone(185, 0.18, { type: 'sawtooth', gain: 0.08, slide: -75 });
  }

  function playCrunch() {
    sound.tone(420, 0.07, { type: 'square', gain: 0.1, slide: -220 });
    sound.tone(620, 0.09, { type: 'triangle', gain: 0.15, delay: 0.06, slide: 140 });
    playSnap();
  }

  function playBulb(on) {
    sound.tone(on ? 660 : 520, 0.13, { type: 'sine', gain: 0.17, slide: on ? 180 : -140 });
  }

  function playSwap() {
    sound.tone(440, 0.09, { type: 'triangle', gain: 0.15, slide: 110 });
    sound.tone(554.37, 0.11, { type: 'triangle', gain: 0.14, delay: 0.06, slide: 70 });
  }

  function playRotate() {
    sound.tone(490, 0.08, { type: 'triangle', gain: 0.14, slide: 90 });
  }

  function playBark() {
    // Cute playful double-yip from Max!
    sound.tone(420, 0.09, { type: 'triangle', gain: 0.18, slide: 210 });
    sound.tone(460, 0.11, { type: 'triangle', gain: 0.16, delay: 0.12, slide: 240 });
  }

  function playBellJingle() {
    sound.tone(1318.5, 0.14, { type: 'sine', gain: 0.14 });
    sound.tone(1567.98, 0.16, { type: 'sine', gain: 0.12, delay: 0.05 });
    sound.tone(1174.66, 0.15, { type: 'sine', gain: 0.11, delay: 0.1 });
  }

  function playWinFanfare() {
    combo = 0;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      sound.tone(f, 0.28, { type: 'triangle', gain: 0.2, delay: idx * 0.085 });
      sound.tone(f * 2, 0.22, { type: 'sine', gain: 0.07, delay: idx * 0.085 + 0.02 });
    });
  }

  function playHeartbeat(sizeStep = 1) {
    const base = 74 + sizeStep * 8;
    const g = 0.22 + sizeStep * 0.05;
    sound.tone(base, 0.16, { type: 'sine', gain: g, slide: -22 });
    sound.tone(base * 1.15, 0.22, { type: 'sine', gain: g * 0.9, delay: 0.18, slide: -28 });
    sound.tone(523.25 * (1 + sizeStep * 0.12), 0.35, { type: 'sine', gain: 0.11, delay: 0.2 });
  }

  return {
    sound,
    unlock,
    startMusic,
    stopMusic,
    playSnap,
    playNudge,
    playSlide,
    playCreak,
    playCrunch,
    playBulb,
    playSwap,
    playRotate,
    playBark,
    playBellJingle,
    playWinFanfare,
    playHeartbeat,
    resetCombo: () => { combo = 0; },
  };
}
