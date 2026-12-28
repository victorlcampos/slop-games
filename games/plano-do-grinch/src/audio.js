// Theatrical Whoville / Grinch Orchestral Soundscape & Foley Engine (Web Audio).
// Sneaky chromatic bassoon-pizzicato motif, metallic sleigh bells, shimmering
// celesta chimes, cozy fireplace crackle, cookie crunch, Max's puppy yip,
// wooden toy clacks, and the swelling orchestral heartbeat finale.

import { createSound } from 'slopkit/sound';

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function createAudio() {
  const sound = createSound({ game: 'plano-do-grinch', volume: 0.5 });
  let musicTimer = null;
  let musicStep = 0;
  let combo = 0;
  let noiseBuf = null;
  let ducking = false;

  // Classic sneaky chromatic holiday-heist bassoon/pizzicato walking motif!
  const SNEAK_BASS = [
    146.83, 0, 164.81, 0, 174.61, 0, 185.0, 0,
    196.0, 0, 185.0, 0, 174.61, 164.81, 146.83, 0,
    146.83, 0, 164.81, 0, 174.61, 0, 220.0, 0,
    196.0, 0, 174.61, 0, 164.81, 0, 146.83, 0,
  ];
  const CELESTA = [
    0, 0, 587.33, 0, 0, 698.46, 0, 783.99,
    0, 880.0, 0, 783.99, 0, 698.46, 587.33, 0,
    0, 0, 659.25, 0, 0, 783.99, 0, 880.0,
    0, 1046.5, 0, 880.0, 0, 783.99, 659.25, 0,
  ];

  function unlock() {
    sound.resume();
  }

  function getNoiseBuffer(c) {
    if (noiseBuf) return noiseBuf;
    const len = Math.floor(c.sampleRate * 0.4);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  /** Warm acoustic pizzicato contrabass / bassoon pluck (sneaky Grinch tip-toe!). */
  function playBassoonPluck(freq, gain = 0.085) {
    const c = sound.resume();
    if (!c || !sound.on) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const flt = c.createBiquadFilter();
    const g = c.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.985, t + 0.19);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(freq * 3.4, t);
    flt.frequency.exponentialRampToValueAtTime(freq * 1.4, t + 0.18);
    flt.Q.value = 2.2;

    const lv = ducking ? gain * 0.35 : gain;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(lv, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);

    osc.connect(flt);
    flt.connect(g);
    g.connect(sound.out());
    osc.start(t);
    osc.stop(t + 0.23);
  }

  /** Shimmering celesta / glockenspiel bell using genuine inharmonic bell partials! */
  function playCelestaBell(freq, gain = 0.055, dur = 0.36, delay = 0) {
    const c = sound.resume();
    if (!c || !sound.on) return;
    const t = c.currentTime + delay;
    const lv = ducking ? gain * 0.42 : gain;

    for (const [ratio, amp, dMul] of [[1.0, 1.0, 1.0], [2.756, 0.32, 0.52], [5.4, 0.12, 0.28]]) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(lv * amp, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * dMul);
      osc.connect(g);
      g.connect(sound.out());
      osc.start(t);
      osc.stop(t + dur * dMul + 0.04);
    }
  }

  /** Metallic sleigh-bell shaker burst (filtered high-Q shimmer). */
  function playSleighBell(gain = 0.04, dur = 0.11, delay = 0) {
    const c = sound.resume();
    if (!c || !sound.on) return;
    const t = c.currentTime + delay;
    const lv = ducking ? gain * 0.4 : gain;

    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6400, t);
    bp.Q.value = 5.5;

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(lv, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(sound.out());
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  /** Soft cozy fireplace crackle pop. */
  function playFireplacePop() {
    const c = sound.resume();
    if (!c || !sound.on) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1400 + Math.random() * 1800, t);
    hp.Q.value = 3;
    const g = c.createGain();
    const lv = ducking ? 0.008 : 0.018;
    g.gain.setValueAtTime(lv, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    src.connect(hp);
    hp.connect(g);
    g.connect(sound.out());
    src.start(t, Math.random() * 0.25, 0.03);
  }

  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!sound.on || !sound.ctx || sound.ctx.state !== 'running') return;
      const step = musicStep++ % SNEAK_BASS.length;
      const bass = SNEAK_BASS[step];
      const bell = CELESTA[step];
      if (bass) playBassoonPluck(bass, 0.072);
      if (bell) playCelestaBell(bell, 0.038, 0.34);
      if (step % 4 === 2) playSleighBell(0.026, 0.09);
      if (Math.random() < 0.22) playFireplacePop();
    }, 240);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setDucking(flag) {
    ducking = !!flag;
  }

  function playSnap() {
    const freq = PENTATONIC[combo++ % PENTATONIC.length];
    playCelestaBell(freq, 0.16, 0.38);
    playCelestaBell(freq * 1.5, 0.09, 0.32, 0.055);
    playSleighBell(0.045, 0.08, 0.02);
  }

  function playNudge() {
    // Warm comedic wooden marimba boing — playful and gentle!
    sound.tone(245, 0.13, { type: 'triangle', gain: 0.15, slide: -65 });
    sound.tone(200, 0.16, { type: 'sine', gain: 0.11, delay: 0.07, slide: 48 });
  }

  function playSlide() {
    const c = sound.resume();
    if (!c || !sound.on) return;
    // Soft sock-slide whoosh on waxed wood floor!
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, t);
    bp.frequency.exponentialRampToValueAtTime(1600, t + 0.14);
    bp.Q.value = 2.4;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    src.connect(bp);
    bp.connect(g);
    g.connect(sound.out());
    src.start(t);
    src.stop(t + 0.18);
  }

  function playCreak() {
    sound.tone(175, 0.19, { type: 'sawtooth', gain: 0.075, slide: -72 });
    sound.tone(280, 0.1, { type: 'triangle', gain: 0.06, delay: 0.12, slide: 90 });
  }

  function playCrunch() {
    // Layered crisp gingerbread cookie bite crunch + cheerful chime!
    const c = sound.resume();
    if (c && sound.on) {
      for (let i = 0; i < 3; i++) {
        const t = c.currentTime + i * 0.048;
        const src = c.createBufferSource();
        src.buffer = getNoiseBuffer(c);
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1800 + i * 450, t);
        bp.Q.value = 1.6;
        const g = c.createGain();
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
        src.connect(bp);
        bp.connect(g);
        g.connect(sound.out());
        src.start(t, i * 0.06, 0.05);
      }
    }
    playSnap();
  }

  function playBulb(on) {
    playCelestaBell(on ? 880 : 587.33, 0.14, 0.28);
  }

  function playSwap() {
    playCelestaBell(523.25, 0.12, 0.22);
    playCelestaBell(659.25, 0.12, 0.24, 0.06);
  }

  function playRotate() {
    sound.tone(420, 0.06, { type: 'triangle', gain: 0.11, slide: 110 });
  }

  function playBark() {
    // Warm playful two-yip puppy bark from Max!
    const c = sound.resume();
    if (!c || !sound.on) return;
    for (let i = 0; i < 2; i++) {
      const t = c.currentTime + i * 0.135;
      const osc = c.createOscillator();
      const flt = c.createBiquadFilter();
      const g = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340 + i * 35, t);
      osc.frequency.exponentialRampToValueAtTime(640 + i * 50, t + 0.045);
      osc.frequency.exponentialRampToValueAtTime(290, t + 0.1);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1150, t);
      flt.Q.value = 2.6;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(flt);
      flt.connect(g);
      g.connect(sound.out());
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  function playBellJingle() {
    playSleighBell(0.14, 0.18, 0);
    playSleighBell(0.12, 0.18, 0.08);
    playCelestaBell(1318.5, 0.12, 0.28, 0);
    playCelestaBell(1567.98, 0.11, 0.3, 0.06);
  }

  function playWinFanfare() {
    combo = 0;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      playCelestaBell(f, 0.16, 0.48, idx * 0.08);
    });
    playSleighBell(0.11, 0.22, 0.12);
    playSleighBell(0.12, 0.26, 0.32);
  }

  function playHeartbeat(sizeStep = 1) {
    const base = 68 + sizeStep * 8;
    const g = 0.24 + sizeStep * 0.05;
    sound.tone(base, 0.18, { type: 'sine', gain: g, slide: -22 });
    sound.tone(base * 1.16, 0.24, { type: 'sine', gain: g * 0.9, delay: 0.18, slide: -26 });
    // Rising magical golden harp arpeggio as the heart grows 1 -> 2 -> 3 sizes!
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => playCelestaBell(f * (1 + (sizeStep - 1) * 0.12), 0.085, 0.55, 0.16 + i * 0.055));
  }

  return {
    sound,
    unlock,
    startMusic,
    stopMusic,
    setDucking,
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
