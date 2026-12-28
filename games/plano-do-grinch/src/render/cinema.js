// Feature-film 2.5D CGI Cinema Engine — locked 60–120 FPS on mobile Canvas2D.
// Composites pre-rendered Illumination-styled WebP backdrops, animated Grinch & Max
// cutouts, glossy CGI holiday props, carved wooden trays, brass-framed parquet boards,
// golden fairy-dust trails, fireplace glow, twinkling bokeh, and multi-depth snow.

import { createPerfGuard, readDevice } from '../display.js';
import { loadAssets } from './assets.js';
import { rotateCells, rotatedWeightCell, pieceBounds } from '../puzzles/pack.js';
import { STOCKING_META } from '../puzzles/stockings.js';

const BULB_PALETTE = {
  red:   { lit: '#ff3b3b', glow: 'rgba(255,68,68,0.85)',   off: '#422024' },
  gold:  { lit: '#ffd83b', glow: 'rgba(255,216,59,0.9)',   off: '#45391e' },
  blue:  { lit: '#38c7ff', glow: 'rgba(56,199,255,0.88)',  off: '#1e3547' },
  green: { lit: '#32e66b', glow: 'rgba(50,230,107,0.85)',  off: '#1c3b28' },
  pink:  { lit: '#ff5eb8', glow: 'rgba(255,94,184,0.85)',  off: '#422238' },
};

const MATCH_SPRITE = {
  hat: 'prop_hat',
  lantern: 'prop_lantern',
  antler: 'prop_antler',
  circle: 'prop_bauble',
  square: 'prop_gift_red',
  triangle: 'prop_pine',
  star: 'prop_star',
};

const ITEM_SPRITE = {
  cookie: 'prop_cookie',
  slipper: 'prop_slipper',
  sock: 'prop_sock',
  cupcake: 'prop_cupcake',
  pudding: 'prop_pudding',
  roast: 'prop_roast',
  star: 'prop_star',
};

const SPARK_COLORS = ['#fde047', '#ff6b6b', '#4ade80', '#38bdf8', '#fffbeb', '#f59e0b'];

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h, focusY = 0.5) {
  if (!img) return;
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / Math.max(1, h);
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  let sx = 0;
  let sy = 0;
  if (ir > br) {
    sw = img.naturalHeight * br;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / br;
    sy = (img.naturalHeight - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Draws a sprite (HTMLImageElement or offscreen Canvas) contained inside (cx, cy, maxW, maxH). */
function drawSpriteFit(ctx, img, cx, cy, maxW, maxH, { scale = 1, rot = 0, alpha = 1, shadow = true } = {}) {
  if (!img) return;
  const iw = img.naturalWidth || img.width || 0;
  const ih = img.naturalHeight || img.height || 0;
  if (!(iw > 0 && ih > 0)) return;
  const aspect = iw / ih;
  let dw = maxW;
  let dh = maxW / aspect;
  if (dh > maxH) {
    dh = maxH;
    dw = maxH * aspect;
  }
  dw *= scale;
  dh *= scale;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  if (shadow) {
    ctx.shadowColor = 'rgba(22, 8, 2, 0.52)';
    ctx.shadowBlur = Math.max(8, dw * 0.14);
    ctx.shadowOffsetY = Math.max(4, dh * 0.08);
  }
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

/** Builds a tinted glowing silhouette version of any prop sprite once (cached on offscreen canvas). */
function createSilhouetteCache() {
  const cache = new Map();
  return function getSilhouette(key, img, tintColor) {
    const ck = `${key}:${tintColor}`;
    if (cache.has(ck)) return cache.get(ck);
    if (!img || typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = tintColor;
    g.fillRect(0, 0, c.width, c.height);
    cache.set(ck, c);
    return c;
  };
}

export function createCinemaEngine(canvas, { onInteract = () => {}, onSwipe = () => {} } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const tier = readDevice();
  const initialDpr = Math.min(window.devicePixelRatio || 1, Math.min(2, tier.maxPixelRatio + 0.25));
  const perf = createPerfGuard(initialDpr, 1.0);
  const assets = loadAssets();
  const getSilhouette = createSilhouetteCache();

  // ---- Responsive State
  let W = window.innerWidth || 390;
  let H = window.innerHeight || 844;
  let dpr = initialDpr;
  let clock = 0;
  let sceneMode = 'menu'; // 'menu' | 'prologue' | 'epilogue' | 'cave' | 'kitchen' | 'tree' | 'fireplace' | 'presents' | 'banquet'

  // ---- Character Living Animation & Spring-Physics State
  const grinchState = {
    mood: 'scheming',
    speaking: false,
    voiceEnergy: 0,
    smoothVoice: 0,
    holdingCookie: true,
    santaHat: false,
    heartSize: 0,
    cheerPulse: 0,
    lookX: 0,
    lookY: 0,
    smoothLookX: 0,
    smoothLookY: 0,
    hopY: 0,
    hopVy: 0,
    squash: 0,
    shakeT: 0,
    impulseX: 0,
    impulseRot: 0,
    patrolX: 0.24,
  };
  const maxState = {
    excited: 0,
    hopY: 0,
    hopVy: 0,
    squash: 0,
    idleHopTimer: 2.4,
    impulseX: 0,
    patrolX: 0.78,
  };

  // ---- Puzzle & Interactive Animation State
  let activePuzzle = null;
  let activeMode = 'kids';
  let hitZones = []; // [{ x, y, w, h, kind, ... }]
  let charZones = []; // tappable character regions (lower priority than puzzle pieces)
  let activeHint = null;
  let wobbles = new Map(); // id -> { t }
  let flights = []; // [{ imgKey, sx, sy, ex, ey, t, dur, size }]
  let slideTrails = []; // [{ points, life, maxLife }]
  let actorAnim = { grinch: null, max: null };
  let sackPulse = 0;
  let sackTint = '#ffd84d';

  // Live pointer drag state (for tactile preschool drag-and-drop & polyomino drag!)
  let drag = null; // { kind, id, x, y, startX, startY, moved, imgKey }

  // ---- Atmospheric Snow & Sparkle Pools (zero per-frame allocations!)
  const snowCount = tier.name === 'phone' ? 58 : 90;
  const snow = Array.from({ length: snowCount }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.5 + Math.random() * 3.8,
    vy: 0.025 + Math.random() * 0.055,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.28 + Math.random() * 0.52,
  }));

  const sparkCount = 130;
  const sparks = Array.from({ length: sparkCount }, () => ({
    life: 0, maxLife: 1, x: 0, y: 0, vx: 0, vy: 0, r: 3, color: '#fde047',
  }));
  let sparkCursor = 0;

  function burst(x, y, { count = 24, color = null, spread = 210 } = {}) {
    for (let i = 0; i < count; i++) {
      const p = sparks[sparkCursor++ % sparkCount];
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * spread;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd - 95;
      p.maxLife = 0.55 + Math.random() * 0.55;
      p.life = p.maxLife;
      p.r = 2.5 + Math.random() * 4.5;
      p.color = color || SPARK_COLORS[i % SPARK_COLORS.length];
    }
  }

  function trailSpark(x, y) {
    const p = sparks[sparkCursor++ % sparkCount];
    p.x = x + (Math.random() - 0.5) * 10;
    p.y = y + (Math.random() - 0.5) * 10;
    p.vx = (Math.random() - 0.5) * 28;
    p.vy = -15 - Math.random() * 35;
    p.maxLife = 0.45 + Math.random() * 0.25;
    p.life = p.maxLife;
    p.r = 2.2 + Math.random() * 3.4;
    p.color = Math.random() > 0.35 ? '#fde047' : '#fff9d6';
  }

  function addFlight(imgKey, sx, sy, ex, ey, size = 78, orbColor = null) {
    flights.push({ imgKey, sx, sy, ex, ey, t: 0, dur: 0.42, size, orbColor });
  }

  function resize(force = false) {
    const nw = window.innerWidth || 390;
    const nh = window.innerHeight || 844;
    if (!force && nw === W && nh === H) return;
    W = nw;
    H = nh;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
  }

  // ---- Stage Metrics Helper (measures live .bottom-stack height so boards NEVER overlap UI!)
  function getStage() {
    const portrait = H >= W * 0.98;
    const stageW = portrait ? W : Math.min(W, H * 1.35);
    const stageX = (W - stageW) / 2;
    const topBar = 54;
    let measuredBottom = portrait ? (activeMode === 'kids' ? 116 : 210) : 92;
    if (typeof document !== 'undefined') {
      const stack = document.querySelector('.bottom-stack');
      if (stack) {
        const rect = stack.getBoundingClientRect();
        if (rect && rect.height > 20) {
          measuredBottom = Math.ceil(H - rect.top) + 12;
        }
      }
    }
    const bottomReserve = portrait ? Math.min(H * 0.36, measuredBottom) : 90;
    const tableY = portrait ? H * 0.39 : H * 0.39;
    return { portrait, stageX, stageW, topBar, bottomReserve, tableY };
  }

  // =========================================================================
  // BACKDROP + LIVING CINEMA ATMOSPHERE
  // =========================================================================

  // Exact source-image split ratios measured from the 576x1024 CGI backdrops!
  const PARLOR_TABLE_SRC = 564 / 1024;
  const FIREPLACE_MANTEL_SRC = 432 / 1024;

  /** Draws an image slice [srcY0..srcY1] covering destination rect (dx, dy, dw, dh). */
  function drawSliceCover(img, srcY0Ratio, srcY1Ratio, dx, dy, dw, dh) {
    if (!img) return;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const sy0 = ih * srcY0Ratio;
    const shFull = ih * (srcY1Ratio - srcY0Ratio);
    const sliceAspect = iw / Math.max(1, shFull);
    const dstAspect = dw / Math.max(1, dh);
    let sx = 0;
    let sw = iw;
    let sy = sy0;
    let sh = shFull;
    if (sliceAspect > dstAspect) {
      sw = shFull * dstAspect;
      sx = (iw - sw) * 0.5;
    } else {
      sh = iw / dstAspect;
      sy = sy0 + (shFull - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  /** Draws a soft feathered radial ambient-occlusion shadow (zero hard ellipse edges!). */
  function drawSoftShadow(cx, cy, rx, ry, color = '24, 9, 2', maxAlpha = 0.42) {
    if (rx <= 0 || ry <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, `rgba(${color}, ${maxAlpha})`);
    g.addColorStop(0.55, `rgba(${color}, ${maxAlpha * 0.48})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Helper: floating cozy warm aroma / bakery steam wisps rising softly. */
  function drawSteamWisps(cx, baseY, count = 3, color = '255, 244, 214') {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const phase = (clock * 0.55 + i * (1 / count)) % 1;
      const y = baseY - phase * 58;
      const x = cx + (i - (count - 1) * 0.5) * 18 + Math.sin(phase * Math.PI * 2.5 + i * 1.4) * 9;
      const alpha = Math.sin(phase * Math.PI) * 0.42;
      ctx.strokeStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 3.2 - phase * 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 10);
      ctx.quadraticCurveTo(x + 7, y, x - 3, y - 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Helper: charming cartoon puppy tail-wag motion arcs beside Max! */
  function drawWagArcs(x, y, scale = 1, active = false) {
    const speed = active ? 16 : 8.5;
    const pulse = 0.45 + 0.55 * Math.sin(clock * speed);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 232, 145, ${(active ? 0.78 : 0.42) * pulse})`;
    ctx.lineWidth = active ? 2.8 : 2.1;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const r = (10 + i * 7) * scale;
      const wagOff = Math.sin(clock * speed + i * 0.5) * 0.25;
      ctx.beginPath();
      ctx.arc(x, y, r, -0.75 + wagOff, 0.35 + wagOff);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Helper: floating sneaky golden musical notes when Grinch plots in Room 1. */
  function drawSneakyNotes(cx, cy) {
    const notes = ['♪', '♫'];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 2; i++) {
      const p = (clock * 0.38 + i * 0.5) % 1;
      const nx = cx + (i === 0 ? -10 : 12) + Math.sin(p * Math.PI * 2 + i) * 10;
      const ny = cy - p * 46;
      const a = Math.sin(p * Math.PI) * 0.78;
      ctx.fillStyle = `rgba(253, 224, 71, ${a.toFixed(3)})`;
      ctx.font = `900 ${Math.round(14 + (1 - p) * 5)}px system-ui, sans-serif`;
      ctx.fillText(notes[i], nx, ny);
    }
    ctx.restore();
  }

  /** Helper: glowing animated multi-color fairy light strand draped over Grinch in Room 3! */
  function drawGrinchFairyLights(gx, baseY, dw, dh) {
    let litRatio = 1;
    if (activePuzzle && activePuzzle.state && activePuzzle.state.family === 'lights') {
      const pz = activePuzzle.state;
      const total = Math.max(1, pz.def.bulbs.length);
      let litCount = 0;
      for (let i = 0; i < total; i++) {
        const isLit = pz.def.kind === 'colorSort' ? !pz.off.has(i) : activePuzzle.isLit(i);
        if (isLit) litCount++;
      }
      litRatio = litCount / total;
    }

    const yCord = baseY - dh * 0.56;
    const x0 = gx - dw * 0.46;
    const x1 = gx + dw * 0.46;
    ctx.save();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, yCord - 10);
    ctx.quadraticCurveTo(gx, yCord + 16, x1, yCord - 6);
    ctx.stroke();

    const colors = ['#ff4b4b', '#ffd83b', '#38c7ff', '#32e66b', '#ff5eb8'];
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.5) / 5;
      const inv = 1 - u;
      const bx = inv * inv * x0 + 2 * inv * u * gx + u * u * x1;
      const by = inv * inv * (yCord - 10) + 2 * inv * u * (yCord + 16) + u * u * (yCord - 6) + 3;
      const bulbOn = litRatio > (i * 0.16);
      const tw = 0.76 + 0.24 * Math.sin(clock * 5.2 + i * 1.3);
      if (bulbOn) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(bx, by, 1, bx, by, 16 * tw);
        g.addColorStop(0, colors[i]);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 16 * tw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = bulbOn ? colors[i] : '#334155';
      ctx.beginPath();
      ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
      ctx.fill();
      if (bulbOn) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - 1.3, by - 1.3, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Helper: renders Max with elastic squash/stretch, head tilt, tail wag & optional antler! */
  function drawAnimatedMax(maxImg, mx, footY, mh, {
    rot = 0,
    antler = false,
    flipX = false,
    spotlight = false,
    wagSide = 1,
  } = {}) {
    if (!maxImg) return;
    const iw = maxImg.naturalWidth || maxImg.width || 1;
    const ih = maxImg.naturalHeight || maxImg.height || 1;
    const aspect = iw / ih;
    const breath = Math.sin(clock * 3.1 + 0.8) * 0.04;
    const stretchY = 1 + breath + Math.min(0.14, maxState.hopY * 0.0055) - maxState.squash * 0.16;
    const stretchX = 1 - breath * 0.65 - Math.min(0.09, maxState.hopY * 0.0035) + maxState.squash * 0.16;
    const dh = mh * stretchY;
    const dw = Math.min(mh * 1.22, mh * aspect) * stretchX;
    const excited = maxState.excited > 0 || maxState.hopY > 6;
    const drawY = footY - maxState.hopY;

    if (spotlight) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 1 + Math.sin(clock * 6) * 0.1;
      const sg = ctx.createRadialGradient(mx, drawY - mh * 0.5, 6, mx, drawY - mh * 0.5, mh * 0.82 * pulse);
      sg.addColorStop(0, 'rgba(255, 232, 110, 0.72)');
      sg.addColorStop(0.55, 'rgba(255, 198, 45, 0.28)');
      sg.addColorStop(1, 'rgba(255, 198, 45, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(mx, drawY - mh * 0.5, mh * 0.82 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wagging motion arcs beside Max's tail!
    drawWagArcs(mx + wagSide * dw * 0.44, drawY - dh * 0.24, mh / 130, excited);

    ctx.save();
    ctx.translate(mx + maxState.impulseX, drawY);
    ctx.rotate(rot);
    if (flipX) ctx.scale(-1, 1);
    ctx.shadowColor = 'rgba(20, 7, 2, 0.48)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(maxImg, -dw / 2, -dh, dw, dh);

    // Optional iconic crooked reindeer antler tied neatly on top of Max's fuzzy crown!
    if (antler) {
      const antImg = assets.get('prop_antler');
      if (antImg) {
        const antLag = Math.sin(clock * 4.4 - 0.55) * 0.1 + rot * 0.45;
        const antSz = mh * 0.52;
        ctx.save();
        ctx.translate(0, -dh * 0.94);
        ctx.rotate(-0.16 + antLag);
        ctx.shadowBlur = 8;
        ctx.drawImage(antImg, -antSz * 0.45, -antSz * 0.9, antSz, antSz);
        ctx.restore();
      }
    }
    ctx.restore();

    charZones.push({
      x: mx - dw * 0.55, y: drawY - dh * 1.08, w: dw * 1.1, h: dh * 1.12,
      kind: 'tapMax', cx: mx, cy: drawY - dh * 0.5,
    });
  }

  /** Helper: computes progress ratio (0..1) of active puzzle so characters react as you solve! */
  function getPuzzleProgress() {
    if (!activePuzzle || !activePuzzle.state) return 0;
    const pz = activePuzzle.state;
    if (pz.family === 'pack' && pz.kind === 'match') return (pz.placed ? pz.placed.size : 0) / Math.max(1, pz.def.items.length);
    if (pz.family === 'pack' && pz.kind === 'poly') return Object.keys(pz.placements || {}).length / Math.max(1, pz.def.pieces.length);
    if (pz.family === 'slide' && pz.kind === 'tapCount') return (pz.collected ? pz.collected.size : 0) / Math.max(1, pz.def.targetCount || 3);
    if (pz.family === 'slide' && pz.kind === 'sizeOrder') return (pz.collected ? pz.collected.size : 0) / Math.max(1, pz.def.sequence.length);
    if (pz.family === 'slide' && pz.kind === 'iceSlide') {
      const total = Math.max(1, (pz.def.targets || []).length);
      let got = 0;
      for (let i = 0; i < total; i++) if (pz.snap.targetMask & (1 << i)) got++;
      return got / total;
    }
    if (pz.family === 'stockings' && pz.clueStatus) {
      const ok = pz.clueStatus.filter(Boolean).length;
      return ok / Math.max(1, pz.clueStatus.length);
    }
    return 0;
  }

  /** Draws the cozy room backdrop + grounded 2-layer animated Grinch & Max (unique in every room!). */
  function drawSceneAndCharacters(st) {
    charZones = [];
    const grinchImg = assets.get(pickGrinchKey());
    const maxImg = assets.get(pickMaxKey());
    const progress = getPuzzleProgress();

    // Silky film-grade breathing + smooth storytelling sway (ZERO rapid jackhammer bouncing!)
    const breath = Math.sin(clock * 2.1) * 0.028;
    const talkAmp = grinchState.smoothVoice;
    const talkLift = talkAmp * 3.2; // subtle gentle lift on phrases, low-pass smoothed!
    const talkTilt = grinchState.speaking
      ? Math.sin(clock * 2.5) * 0.042 * (0.35 + talkAmp * 0.65)
      : 0;
    const comicShake = grinchState.shakeT > 0 ? Math.sin(grinchState.shakeT * 26) * 0.1 * (grinchState.shakeT / 0.55) : 0;
    const comicShiftX = grinchState.shakeT > 0 ? Math.sin(grinchState.shakeT * 26) * 8 * (grinchState.shakeT / 0.55) : 0;
    const baseSwayX = Math.sin(clock * 1.15) * 6 + grinchState.smoothLookX * 9 + grinchState.impulseX + comicShiftX;
    const baseLeanRot = grinchState.smoothLookX * 0.085 + Math.sin(clock * 1.35) * 0.042 + talkTilt + grinchState.impulseRot + comicShake;
    const gStretchY = 1 + breath + talkAmp * 0.025 + Math.min(0.09, grinchState.hopY * 0.0038) - grinchState.squash * 0.11;
    const gStretchX = 1 - breath * 0.55 - talkAmp * 0.012 - Math.min(0.06, grinchState.hopY * 0.0025) + grinchState.squash * 0.11;

    const maxTilt = Math.sin(clock * 1.9 + 0.4) * 0.075 - grinchState.smoothLookX * 0.065
      + (maxState.excited > 0 ? Math.sin(clock * 5.2) * 0.07 : 0);

    const px = grinchState.smoothLookX * -6;
    const isVista = sceneMode === 'menu' || sceneMode === 'prologue' || sceneMode === 'epilogue';

    // Helper to draw Grinch anchored cleanly at waist/feet with silky elastic animation & hitbox
    const drawGrinchAt = (gx, baseY, charH, { extraRot = 0, extraY = 0, flipX = false, shadowBlur = 18 } = {}) => {
      if (!grinchImg) return { dw: 0, dh: 0, x: gx, y: baseY };
      const aspect = grinchImg.naturalWidth / grinchImg.naturalHeight;
      const dh = charH * gStretchY;
      const dw = charH * aspect * gStretchX;
      const drawY = baseY - talkLift - grinchState.hopY + extraY;
      ctx.save();
      ctx.translate(gx, drawY);
      ctx.rotate(baseLeanRot + extraRot);
      if (flipX) ctx.scale(-1, 1);
      ctx.shadowColor = 'rgba(20, 6, 2, 0.52)';
      ctx.shadowBlur = shadowBlur;
      ctx.drawImage(grinchImg, -dw / 2, -dh, dw, dh);
      ctx.restore();
      charZones.push({
        x: gx - dw * 0.48, y: drawY - dh * 0.98, w: dw * 0.96, h: dh * 0.95,
        kind: 'tapGrinch', cx: gx, cy: drawY - dh * 0.5,
      });
      return { dw, dh, x: gx, y: drawY };
    };

    // ---------------- 1. MOUNT CRUMPIT VISTA (Menu, Prologue, Epilogue) ----------------
    if (isVista) {
      const bg = assets.get('bg_crumpit');
      if (bg) drawCoverImage(ctx, bg, px - 8, -4, W + 16, H + 8, 0.48);
      else { ctx.fillStyle = '#0d2238'; ctx.fillRect(0, 0, W, H); }

      const vig = ctx.createLinearGradient(0, 0, 0, H);
      vig.addColorStop(0, 'rgba(6, 18, 34, 0.42)');
      vig.addColorStop(0.32, 'rgba(6, 18, 34, 0)');
      vig.addColorStop(1, 'rgba(6, 18, 34, 0.48)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      const heroH = st.portrait ? Math.min(260, H * 0.31) : Math.min(245, H * 0.56);
      const hillY = st.portrait ? H * 0.515 : H * 0.64;
      const gx = W * 0.5 - heroH * 0.22 + baseSwayX * 0.55;
      const mx = W * 0.5 + heroH * 0.44 + Math.sin(clock * 1.4) * 4;

      // Epilogue glowing heart sunbeams behind the Grinch
      if (grinchState.heartSize > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const beat = 1 + Math.pow(Math.max(0, Math.sin(clock * (3.4 + grinchState.heartSize))), 6) * 0.22;
        const rad = heroH * (0.48 + grinchState.heartSize * 0.24) * beat;
        const hg = ctx.createRadialGradient(gx, hillY - heroH * 0.34, 10, gx, hillY - heroH * 0.34, rad);
        hg.addColorStop(0, 'rgba(255, 90, 120, 0.85)');
        hg.addColorStop(0.45, 'rgba(255, 210, 80, 0.48)');
        hg.addColorStop(1, 'rgba(255, 210, 80, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(gx, hillY - heroH * 0.34, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawGrinchAt(gx, hillY + 26, heroH, { shadowBlur: 20 });

      // Foreground painterly twilight snowbank ridge overlapping Grinch's lower waist seamlessly!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-4, H + 4);
      ctx.lineTo(-4, hillY + 14);
      ctx.quadraticCurveTo(W * 0.28, hillY - 26, W * 0.58, hillY + 2);
      ctx.quadraticCurveTo(W * 0.82, hillY + 18, W + 4, hillY - 6);
      ctx.lineTo(W + 4, H + 4);
      ctx.closePath();
      const driftG = ctx.createLinearGradient(0, hillY - 26, 0, hillY + 195);
      driftG.addColorStop(0, '#eef7ff');
      driftG.addColorStop(0.16, '#cde3f8');
      driftG.addColorStop(0.42, 'rgba(134, 168, 206, 0.86)');
      driftG.addColorStop(0.74, 'rgba(56, 86, 122, 0.48)');
      driftG.addColorStop(1, 'rgba(14, 30, 52, 0)');
      ctx.fillStyle = driftG;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-4, hillY + 14);
      ctx.quadraticCurveTo(W * 0.28, hillY - 26, W * 0.58, hillY + 2);
      ctx.quadraticCurveTo(W * 0.82, hillY + 18, W + 4, hillY - 6);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Max sits & hops playfully on top of the snow hill!
      const mh = heroH * 0.62;
      drawSoftShadow(mx, hillY + 4, mh * 0.52, mh * 0.14, '24, 52, 88', 0.45);
      drawAnimatedMax(maxImg, mx, hillY + 2, mh, {
        rot: maxTilt,
        antler: sceneMode === 'prologue',
      });

      // Radiant expanding golden love rings in Epilogue
      if (grinchState.heartSize > 0) {
        const beat = 1 + Math.pow(Math.max(0, Math.sin(clock * (3.4 + grinchState.heartSize))), 6) * 0.2;
        const hx = gx + heroH * 0.05;
        const hy = hillY - heroH * 0.18 - talkLift;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let ring = 1; ring <= grinchState.heartSize; ring++) {
          const rr = (22 + ring * 22) * beat;
          ctx.strokeStyle = `rgba(255, 224, 102, ${0.72 - ring * 0.14})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(hx, hy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }

    // ---------------- 2. FOCAL CHRISTMAS TREE ROOM (Cap 3: Fairy-Light Tangle + Rolling Bauble!) ----------------
    if (sceneMode === 'tree') {
      const bg = assets.get('bg_tree');
      if (bg) drawCoverImage(ctx, bg, px - 6, -4, W + 12, H + 8, 0.5);
      else { ctx.fillStyle = '#2d0f12'; ctx.fillRect(0, 0, W, H); }
      drawParlorGlowAndBokeh(st, false);

      const floorY = st.portrait ? H - st.bottomReserve - 4 : H - 72;
      const charH = st.portrait ? Math.min(156, H * 0.185) : Math.min(188, H * 0.34);
      const peekBob = Math.sin(clock * 2.2) * 8; // Grinch ducks down & peeks up playfully behind gifts!
      const treeSpread = Math.min(W * 0.34, H * 0.42);
      const gx = (st.portrait ? W * 0.17 : Math.max(charH * 0.68, W * 0.5 - treeSpread)) + baseSwayX * 0.35;
      const mx = (st.portrait ? W * 0.84 : Math.min(W - charH * 0.55, W * 0.5 + treeSpread)) + Math.sin(clock * 1.9) * 5;

      drawSoftShadow(gx, floorY + 2, charH * 0.58, 15, '22, 8, 2', 0.52);
      drawSoftShadow(mx, floorY + 2, charH * 0.42, 12, '22, 8, 2', 0.48);

      // Grinch peeks from behind wrapped gifts, tangled in a LIVE synchronized fairy-light cord!
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, floorY - 8);
      ctx.clip();
      const gBox = drawGrinchAt(gx, floorY + 12 + peekBob, charH, { extraRot: 0.05, shadowBlur: 14 });
      ctx.restore();

      // Foreground wrapped CGI gifts sitting firmly on the floor concealing Grinch's lower waist!
      const giftSz = charH * 0.44;
      drawSpriteFit(ctx, assets.get('prop_gift_green'), gx - giftSz * 0.58, floorY - giftSz * 0.36, giftSz * 0.92, giftSz * 0.92, { rot: -0.08 });
      drawSpriteFit(ctx, assets.get('prop_gift_red'), gx + giftSz * 0.24, floorY - giftSz * 0.34, giftSz * 1.02, giftSz * 1.02, { rot: 0.06 });
      // Draw synchronized glowing fairy lights brightly across Grinch's shoulders & ears!
      if (gBox.dw > 0) drawGrinchFairyLights(gBox.x, gBox.y, gBox.dw, gBox.dh);

      // Max playfully batting a shiny red CGI bauble rolling & bouncing at his paws!
      const mh = charH * 0.72;
      const ballPhase = Math.sin(clock * 2.3);
      const ballX = mx - mh * 0.46 + ballPhase * 16;
      const ballHop = Math.abs(Math.sin(clock * 4.6)) * 10;
      const ballY = floorY - 16 - ballHop;
      drawAnimatedMax(maxImg, mx, floorY + 2, mh, { rot: maxTilt - ballPhase * 0.07, wagSide: 1 });
      drawSoftShadow(ballX, floorY + 2, 16, 5, '20, 6, 2', 0.36);
      drawSpriteFit(ctx, assets.get('prop_bauble'), ballX, ballY, 34, 34, { rot: ballPhase * 1.4 });
      return;
    }

    // ---------------- 3. FIREPLACE MANTEL ROOM (Cap 4: Tiptoeing Patrol + Candy Cane + Embers!) ----------------
    if (sceneMode === 'fireplace') {
      const bg = assets.get('bg_fireplace');
      const mantelScreenY = st.portrait ? H * 0.425 : H * 0.42;

      if (bg) {
        drawSliceCover(bg, 0, FIREPLACE_MANTEL_SRC, px - 6, 0, W + 12, mantelScreenY + 4);
      } else {
        ctx.fillStyle = '#3b1510';
        ctx.fillRect(0, 0, W, mantelScreenY);
      }

      // Compute Grinch's sneaky tiptoe patrol target along the mantel (tracks selected stocking!)
      let targetPatrol = st.portrait
        ? 0.24 + Math.sin(clock * 0.65) * 0.1
        : 0.16 + Math.sin(clock * 0.65) * 0.06;
      if (activePuzzle && activePuzzle.state && activePuzzle.state.family === 'stockings') {
        const pz = activePuzzle.state;
        const sel = pz.selectedHook ?? pz.selectedIdx;
        if (sel !== null && sel !== undefined && sel >= 0) {
          const n = pz.order ? pz.order.length : 4;
          targetPatrol = Math.max(0.18, Math.min(0.56, 0.16 + ((sel + 0.5) / n) * 0.52));
        }
      }
      grinchState.patrolX += (targetPatrol - grinchState.patrolX) * 0.06;
      const tiptoeBob = Math.sin(clock * 2.2) * 3.5;

      const charH = st.portrait ? Math.min(182, mantelScreenY - st.topBar + 26) : Math.min(160, mantelScreenY - 12);
      const gx = W * grinchState.patrolX + comicShiftX * 0.6;
      const mx = W * (st.portrait ? 0.8 : 0.85) + Math.sin(clock * 1.5) * 4;

      const gBox = drawGrinchAt(gx, mantelScreenY + 26, charH, { extraY: tiptoeBob, shadowBlur: 16 });

      // Swinging peppermint candy cane carried sneakily by Grinch above the mantel!
      if (gBox.dw > 0) {
        drawSpriteFit(
          ctx,
          assets.get('prop_cane'),
          gBox.x + gBox.dw * 0.42,
          gBox.y - gBox.dh * 0.36,
          charH * 0.36,
          charH * 0.36,
          { rot: 0.25 + Math.sin(clock * 3.1) * 0.22 }
        );
      }

      // Cozy Max warming by the fire, tilting curiously toward the selected stocking!
      const mh = charH * 0.66;
      drawAnimatedMax(maxImg, mx, mantelScreenY + 14, mh, { rot: maxTilt, wagSide: 1 });

      // Layer 3: Carved wooden mantel beam, brick hearth & roaring fire OVER their waists!
      if (bg) {
        drawSliceCover(bg, FIREPLACE_MANTEL_SRC, 1, px - 6, mantelScreenY, W + 12, H - mantelScreenY + 4);
      }
      // Rising golden fireplace embers dancing above the warm hearth!
      drawSteamWisps(W * 0.5, H * 0.72, 4, '255, 196, 82');
      drawParlorGlowAndBokeh(st, true);
      return;
    }

    // ---------------- 4. COZY PARLOR TABLETOP ROOMS (Caps 1, 2, 5, 6 — EACH UNIQUE!) ----------------
    const bg = assets.get('bg_parlor');
    const tableY = st.tableY;

    // Layer 1: Upper crimson golden-swirl parlor
    if (bg) {
      drawSliceCover(bg, 0, PARLOR_TABLE_SRC, px - 6, 0, W + 12, tableY + 3);
    } else {
      ctx.fillStyle = '#5a1216';
      ctx.fillRect(0, 0, W, tableY);
    }

    const charH = st.portrait
      ? Math.min(248, tableY - st.topBar + 42)
      : Math.min(168, tableY - st.topBar + 34);
    const mh = charH * 0.66;

    // Subtle room-by-room staging choreography so every parlor room feels distinct & alive!
    let gx = (st.portrait ? W * 0.35 : W * 0.15) + baseSwayX;
    let mx = (st.portrait ? W * 0.74 : W * 0.85) + Math.sin(clock * 1.7) * 5;
    let gExtraRot = 0;
    let gExtraY = 0;
    let gFlip = false;
    let maxAntler = false;
    let maxSpotlight = false;
    let maxFlip = false;

    if (sceneMode === 'cave') {
      // Room 1 (Sleigh Prep): mischievous periodic peek + swinging golden lantern + Reindeer-Antler Max!
      gExtraY = Math.sin(clock * 1.9) * 6;
      maxAntler = true;
    } else if (sceneMode === 'kitchen') {
      // Room 2 (Cookie Kitchen): Grinch holds & happily sways his iced gingerbread cookie; Max sniffs eagerly!
      gExtraRot = Math.sin(clock * 2.0) * 0.055;
      gExtraY = Math.sin(clock * 2.0) * -3.5;
      maxFlip = st.portrait; // Max looks eagerly inward toward Grinch's cookie!
    } else if (sceneMode === 'presents') {
      // Room 5 (Present Sack): Mirrored dynamic staging — Max juggling star on LEFT, Grinch heaving gift stack on RIGHT!
      const heave = Math.sin(clock * (1.8 + progress * 1.1));
      gx = (st.portrait ? W * 0.66 : W * 0.84) + baseSwayX * 0.8 + heave * (5 + progress * 6);
      mx = (st.portrait ? W * 0.24 : W * 0.15) + Math.sin(clock * 1.6) * 5;
      gFlip = true;
      maxFlip = true;
      gExtraRot = heave * (0.05 + progress * 0.04);
      gExtraY = Math.sin(clock * 1.8) * 3.5;
    } else if (sceneMode === 'banquet') {
      // Room 6 (Grand Feast): Joyful Grinch celebrating + Antler Max dancing + Active Actor spotlight!
      gExtraY = Math.sin(clock * 2.6) * -4.5;
      gExtraRot = Math.sin(clock * 2.1) * 0.055;
      maxAntler = true;
      if (activePuzzle && activePuzzle.state && activePuzzle.state.activeActor === 'max') {
        maxSpotlight = true;
      }
    }

    // Room 5: Live-growing stack of wrapped CGI gifts peeking BEHIND/BESIDE Grinch as pieces pack in!
    if (sceneMode === 'presents') {
      const pileProps = ['prop_gift_red', 'prop_gift_green', 'prop_gift_crystal', 'prop_bauble'];
      const visibleCount = Math.max(3, Math.min(4, 3 + Math.floor(progress * 2)));
      for (let i = 0; i < visibleCount; i++) {
        const pxGift = gx + charH * 0.34 - (i % 2) * 32;
        const pyGift = tableY - 12 - Math.floor(i / 2) * 34 + Math.sin(clock * 2.6 + i) * 3;
        drawSpriteFit(ctx, assets.get(pileProps[i]), pxGift, pyGift, 48, 48, { rot: (i - 1.5) * 0.14 });
      }
    }

    // Draw Grinch (Layer 2)
    const gBox = drawGrinchAt(gx, tableY + (st.portrait ? 34 : 24), charH, {
      extraRot: gExtraRot,
      extraY: gExtraY,
      flipX: gFlip,
      shadowBlur: 18,
    });

    // Room-specific animated prop beside Grinch!
    if (sceneMode === 'cave' && gBox.dw > 0) {
      // Swinging glowing brass lantern + floating sneaky musical notes!
      const lx = gBox.x - gBox.dw * 0.46;
      const ly = gBox.y - gBox.dh * 0.34 + Math.sin(clock * 2.5) * 4;
      const lRot = Math.sin(clock * 2.5) * 0.22;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 42);
      lg.addColorStop(0, 'rgba(255, 224, 110, 0.58)');
      lg.addColorStop(1, 'rgba(255, 190, 45, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawSpriteFit(ctx, assets.get('prop_lantern'), lx, ly, 48, 48, { rot: lRot });
      drawSneakyNotes(gBox.x + gBox.dw * 0.34, gBox.y - gBox.dh * 0.72);
    } else if (sceneMode === 'kitchen' && gBox.dw > 0) {
      // Rising warm bakery cookie steam wisps!
      drawSteamWisps(gBox.x - gBox.dw * 0.32, gBox.y - gBox.dh * 0.44, 3, '255, 245, 220');
    } else if (sceneMode === 'banquet' && gBox.dw > 0) {
      // Savory feast aroma wisps + floating mini roast/cupcake beside joyful Grinch!
      drawSteamWisps(gBox.x, gBox.y - gBox.dh * 0.25, 3, '255, 232, 165');
      drawSpriteFit(
        ctx,
        assets.get('prop_cupcake'),
        gBox.x - gBox.dw * 0.45,
        tableY - 22 + Math.sin(clock * 3.4) * 5,
        44,
        44,
        { rot: Math.sin(clock * 2.2) * 0.14 }
      );
    }

    // Draw Max (Layer 2) with room-specific sniff / antler / juggling star animation!
    const sniffNod = sceneMode === 'kitchen' ? Math.sin(clock * 3.4) * 0.04 : 0;
    const maxBaseY = tableY + 18 + (sceneMode === 'kitchen' ? Math.sin(clock * 2.4) * 2.5 : 0);
    drawAnimatedMax(maxImg, mx, maxBaseY, mh, {
      rot: maxTilt + sniffNod,
      antler: maxAntler,
      flipX: maxFlip,
      spotlight: maxSpotlight,
      wagSide: maxFlip ? -1 : 1,
    });

    if (sceneMode === 'presents') {
      // Max playfully bounces a sparkling golden Christmas star above his paws!
      const starBob = Math.abs(Math.sin(clock * 4.0)) * 18;
      drawSpriteFit(ctx, assets.get('prop_star'), mx - mh * 0.36, tableY - 24 - starBob, 40, 40, {
        rot: clock * 1.4,
      });
    } else if (sceneMode === 'kitchen') {
      // Cute floating warm scent sparkle heading to Max's sniffing nose!
      drawSteamWisps(mx - mh * 0.26, tableY - mh * 0.48, 2, '255, 225, 175');
    }

    // Layer 3: Real lacquered oak wooden tabletop from bg_parlor composited OVER their lower waist!
    if (bg) {
      drawSliceCover(bg, PARLOR_TABLE_SRC, 1, px - 6, tableY, W + 12, H - tableY + 4);
    } else {
      ctx.fillStyle = '#7c451c';
      ctx.fillRect(0, tableY, W, H - tableY);
    }

    // Crisp warm wooden table edge highlight + soft feathered ambient occlusion shadows!
    ctx.save();
    const lipG = ctx.createLinearGradient(0, tableY - 2, 0, tableY + 14);
    lipG.addColorStop(0, 'rgba(255, 224, 160, 0.36)');
    lipG.addColorStop(0.28, 'rgba(42, 16, 4, 0.32)');
    lipG.addColorStop(1, 'rgba(42, 16, 4, 0)');
    ctx.fillStyle = lipG;
    ctx.fillRect(0, tableY - 2, W, 16);
    ctx.restore();

    drawSoftShadow(gx, tableY + 6, charH * 0.42, 13, '24, 8, 2', 0.38);
    drawSoftShadow(mx, tableY + 5, charH * 0.3, 10, '24, 8, 2', 0.34);

    drawParlorGlowAndBokeh(st, false);
  }

  function drawParlorGlowAndBokeh(st, isFireplace) {
    const flick = 0.08 + Math.sin(clock * 6.8) * 0.025 + Math.sin(clock * 11.4) * 0.014;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gx = isFireplace ? W * 0.5 : W * 0.08;
    const gy = isFireplace ? H * 0.68 : st.tableY - 24;
    const fg = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(W, H) * 0.44);
    fg.addColorStop(0, `rgba(255, 148, 48, ${flick * 1.4})`);
    fg.addColorStop(0.55, `rgba(255, 110, 32, ${flick * 0.5})`);
    fg.addColorStop(1, 'rgba(255, 110, 32, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);

    const bokehColors = ['255,75,75', '255,214,68', '74,230,120', '72,196,255', '255,140,210'];
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      const bx = W * (0.06 + u * 0.88);
      const by = H * (0.08 + Math.sin(u * Math.PI * 2) * 0.03);
      const tw = 0.2 + 0.22 * Math.sin(clock * 2.4 + i * 1.15);
      const br = 16 + (i % 3) * 8;
      const bgGrad = ctx.createRadialGradient(bx, by, 1, bx, by, br);
      bgGrad.addColorStop(0, `rgba(${bokehColors[i % bokehColors.length]}, ${tw})`);
      bgGrad.addColorStop(1, `rgba(${bokehColors[i % bokehColors.length]}, 0)`);
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // INTERACTIVE 2.5D BOARDS & GLOSSY CGI PUZZLE PROPS (ALL 4 FAMILIES)
  // =========================================================================

  function getWobbleOffset(id) {
    const w = wobbles.get(id);
    if (!w) return 0;
    return Math.sin(w.t * 46) * 11 * (w.t / 0.42);
  }

  function drawHintRing(x, y, radius) {
    const pulse = 1 + Math.sin(clock * 6.5) * 0.14;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius * 1.35 * pulse);
    g.addColorStop(0, 'rgba(255, 232, 105, 0.65)');
    g.addColorStop(0.65, 'rgba(255, 198, 45, 0.35)');
    g.addColorStop(1, 'rgba(255, 198, 45, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.35 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff59d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** Draws crisp mathematically centered vector icons for colorblind symbols (zero emoji drift!). */
  function drawVectorSymbol(cx, cy, r, sym) {
    const s = String(sym).replace(/\uFE0F/g, '');
    ctx.save();
    ctx.translate(cx, cy);
    if (s === '★' || s === '⭐') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 0.72 : r * 0.32;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return true;
    }
    if (s === '☀') {
      ctx.strokeStyle = '#fde047';
      ctx.fillStyle = '#fbbf24';
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
        ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }
    if (s === '🌲' || s === '🎄') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.68);
      ctx.lineTo(r * 0.48, r * 0.02);
      ctx.lineTo(r * 0.22, r * 0.02);
      ctx.lineTo(r * 0.58, r * 0.44);
      ctx.lineTo(-r * 0.58, r * 0.44);
      ctx.lineTo(-r * 0.22, r * 0.02);
      ctx.lineTo(-r * 0.48, r * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-r * 0.14, r * 0.42, r * 0.28, r * 0.24);
      ctx.restore();
      return true;
    }
    if (s === '❄') {
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = Math.max(1.6, r * 0.15);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
        ctx.stroke();
      }
      ctx.restore();
      return true;
    }
    if (s === '❤' || s === '♥') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.56);
      ctx.bezierCurveTo(-r * 0.85, r * 0.08, -r * 0.72, -r * 0.62, 0, -r * 0.18);
      ctx.bezierCurveTo(r * 0.72, -r * 0.62, r * 0.85, r * 0.08, 0, r * 0.56);
      ctx.fill();
      ctx.restore();
      return true;
    }
    if (s === '◆') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.66);
      ctx.lineTo(r * 0.54, 0);
      ctx.lineTo(0, r * 0.66);
      ctx.lineTo(-r * 0.54, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return true;
    }
    if (s === '▲') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(r * 0.62, r * 0.5);
      ctx.lineTo(-r * 0.62, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return true;
    }
    if (s === '●') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }
    ctx.restore();
    return false;
  }

  function drawBadge(cx, cy, r, text, { bg = '#162820', border = '#fde047', fg = '#fffbeb', fontScale = 0.9 } = {}) {
    ctx.save();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.stroke();
    if (!drawVectorSymbol(cx, cy, r, text)) {
      ctx.fillStyle = fg;
      ctx.font = `900 ${Math.round(r * fontScale)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(text), cx, cy + 0.5);
    }
    ctx.restore();
  }

  function pickGrinchKey() {
    if (grinchState.heartSize > 0 || grinchState.mood === 'heartGrown') return 'grinch_heart';
    if (grinchState.cheerPulse > 0.12 || grinchState.mood === 'happy') return 'grinch_happy';
    if (sceneMode === 'kitchen' || grinchState.holdingCookie) return 'grinch_cookie';
    if (sceneMode === 'banquet') return 'grinch_happy';
    return 'grinch_scheming';
  }

  function pickMaxKey() {
    if (sceneMode === 'epilogue') return 'max_jump';
    if (maxState.excited > 0 || maxState.hopY > 8) return 'max_jump';
    if (sceneMode === 'banquet' && activePuzzle && activePuzzle.state && activePuzzle.state.activeActor === 'max') {
      return 'max_jump';
    }
    return 'max_sit';
  }

  /** Draws an ornate carved curved wooden Sleigh Tray (Cap 1 Kids — direct homage to approved Print 2!). */
  function drawCarvedSleighTray(x, y, w, h) {
    const traceSleigh = (pad) => {
      const lx = x - 8 + pad;
      const rx = x + w + 8 - pad;
      const ty = y + pad;
      const by = y + h - pad;
      const midX = x + w * 0.52;
      ctx.beginPath();
      // Left scalloped backrest curl (higher on the left, gracefully dipping toward the middle)
      ctx.moveTo(lx + 10, by - 4);
      ctx.bezierCurveTo(lx - 12, by - 6, lx - 14, ty - 10, lx + 12, ty - 14);
      ctx.bezierCurveTo(lx + w * 0.24, ty - 18, midX - w * 0.08, ty + 2, midX + w * 0.08, ty + 2);
      // Right curved sleigh prow scroll!
      ctx.bezierCurveTo(rx - w * 0.2, ty + 2, rx - 14, ty - 16, rx - 4, ty - 12);
      ctx.bezierCurveTo(rx + 12, ty - 4, rx + 10, by - 6, rx - 14, by - 2);
      ctx.lineTo(lx + 10, by - 4);
      ctx.closePath();
    };

    ctx.save();
    // Soft grounded shadow directly on the oak tabletop
    drawSoftShadow(x + w * 0.5, y + h + 16, w * 0.54, 14, '22, 8, 2', 0.44);

    // Sculpted wooden sleigh runners with upturned decorative curl on the right!
    ctx.save();
    ctx.shadowColor = 'rgba(20, 7, 2, 0.55)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = '#783b12';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h + 13);
    ctx.lineTo(x + w + 4, y + h + 13);
    ctx.bezierCurveTo(x + w + 26, y + h + 13, x + w + 28, y + h - 14, x + w + 12, y + h - 12);
    ctx.stroke();
    ctx.strokeStyle = '#d48d3b';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 232, 168, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Vertical carved wooden runner struts
    ctx.strokeStyle = '#6b320d';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.22, y + h - 4);
    ctx.lineTo(x + w * 0.22, y + h + 12);
    ctx.moveTo(x + w * 0.76, y + h - 4);
    ctx.lineTo(x + w * 0.76, y + h + 12);
    ctx.stroke();
    ctx.restore();

    // Outer sculpted honey-oak sleigh shell
    ctx.save();
    ctx.shadowColor = 'rgba(22, 8, 2, 0.58)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 9;
    const woodGrad = ctx.createLinearGradient(x, y - 16, x, y + h);
    woodGrad.addColorStop(0, '#d89348');
    woodGrad.addColorStop(0.42, '#a86024');
    woodGrad.addColorStop(1, '#6c3510');
    traceSleigh(0);
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Beveled golden-oak outer edge highlight
    ctx.strokeStyle = '#f5ca72';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();

    // Curved recessed darker walnut interior following the sleigh's exact wave!
    ctx.save();
    traceSleigh(10);
    const innerG = ctx.createLinearGradient(x, y, x, y + h);
    innerG.addColorStop(0, '#6a3814');
    innerG.addColorStop(0.55, '#53290c');
    innerG.addColorStop(1, '#3d1c07');
    ctx.fillStyle = innerG;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 145, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /** Draws an ornate brass-trimmed carved wooden tray or inlaid parquet frame. */
  function drawWoodBoardFrame(x, y, w, h, { theme = 'parquet' } = {}) {
    ctx.save();
    // Soft deep tabletop drop shadow
    ctx.shadowColor = 'rgba(24, 9, 2, 0.62)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;

    // Outer gleaming brass & carved mahogany rim
    const rimGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (theme === 'sack') {
      rimGrad.addColorStop(0, '#f59e0b');
      rimGrad.addColorStop(0.5, '#fde047');
      rimGrad.addColorStop(1, '#b45309');
    } else {
      rimGrad.addColorStop(0, '#d9962b');
      rimGrad.addColorStop(0.5, '#7c3f14');
      rimGrad.addColorStop(1, '#f0b649');
    }
    roundRectPath(ctx, x - 11, y - 11, w + 22, h + 22, 22);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Inner surface (rich dark walnut wood or plush crimson velvet)
    const innerGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (theme === 'sack') {
      innerGrad.addColorStop(0, '#a8181f');
      innerGrad.addColorStop(1, '#6e0d12');
    } else {
      innerGrad.addColorStop(0, '#6c3a16');
      innerGrad.addColorStop(1, '#4b240b');
    }
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 130, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawBoard(st) {
    hitZones = [];
    if (!activePuzzle) return;
    const pz = activePuzzle.state;

    if (pz.family === 'pack' && pz.kind === 'match') drawPackMatch(st, pz);
    else if (pz.family === 'pack' && pz.kind === 'poly') drawPackPoly(st, pz);
    else if (pz.family === 'slide' && pz.kind === 'tapCount') drawTapCount(st, pz);
    else if (pz.family === 'slide' && pz.kind === 'sizeOrder') drawSizeOrder(st, pz);
    else if (pz.family === 'slide' && pz.kind === 'iceSlide') drawIceSlide(st, pz);
    else if (pz.family === 'lights') drawLightsTree(st, pz);
    else if (pz.family === 'stockings') drawStockingsMantel(st, pz);
  }

  // ---- 1A. Preschool Carved Sleigh / Velvet Sack Silhouette Match (Caps 1 & 5 Kids)
  function drawPackMatch(st, pz) {
    const items = pz.def.items;
    const n = items.length;
    const areaTop = st.portrait ? st.tableY + 14 : st.topBar + 16;
    const areaBot = H - st.bottomReserve;
    const areaH = Math.max(210, areaBot - areaTop);
    const trayW = Math.min(st.portrait ? W - 44 : 440, n === 3 ? 336 : 362);
    const trayH = Math.min(134, areaH * 0.43);
    const trayX = (W - trayW) / 2;
    const trayY = areaTop + 18;

    if (pz.def.trayTheme === 'sled') {
      drawCarvedSleighTray(trayX, trayY, trayW, trayH);
    } else {
      drawWoodBoardFrame(trayX, trayY, trayW, trayH, { theme: 'sack' });
    }

    const stepX = trayW / n;
    const slotR = Math.min(stepX * 0.4, trayH * 0.38);

    // Draw recessed glowing silhouette slots inside the carved tray!
    items.forEach((item, idx) => {
      const cx = trayX + stepX * (idx + 0.5) + getWobbleOffset(`slot:${item.id}`);
      const cy = trayY + trayH * 0.5;
      const placed = pz.placed.has(item.id);
      const isHintSlot = activeHint && activeHint.slotId === item.id && pz.selected === item.id;

      // Carved recessed wooden well + warm golden inner glow
      ctx.save();
      const wellG = ctx.createRadialGradient(cx, cy, slotR * 0.15, cx, cy, slotR * 1.15);
      wellG.addColorStop(0, placed ? 'rgba(255, 224, 110, 0.32)' : 'rgba(255, 215, 95, 0.45)');
      wellG.addColorStop(0.7, 'rgba(54, 24, 6, 0.72)');
      wellG.addColorStop(1, 'rgba(32, 12, 3, 0.88)');
      ctx.fillStyle = wellG;
      ctx.beginPath();
      ctx.arc(cx, cy, slotR * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = placed ? '#fde047' : 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = placed ? 3.5 : 2.5;
      ctx.stroke();
      ctx.restore();

      const spKey = MATCH_SPRITE[item.shape] || 'prop_star';
      const img = assets.get(spKey);
      if (placed) {
        drawSpriteFit(ctx, img, cx, cy, slotR * 1.75, slotR * 1.75, { scale: 1.02 });
      } else {
        const sil = getSilhouette(spKey, img, '#ffe58f');
        if (sil) {
          drawSpriteFit(ctx, sil, cx, cy, slotR * 1.55, slotR * 1.55, { alpha: 0.5, shadow: false });
        }
        drawBadge(cx, cy + slotR * 0.85, 13, item.symbol, { bg: '#2c1406', border: item.color, fontScale: 1.05 });
      }

      if (isHintSlot) drawHintRing(cx, cy, slotR * 1.15);

      hitZones.push({
        x: cx - slotR * 1.35, y: cy - slotR * 1.35, w: slotR * 2.7, h: slotR * 2.7,
        kind: 'matchSlot', id: item.id, cx, cy,
      });
    });

    // Loose glossy 3D CGI pieces waiting on the wooden table below the tray!
    const looseY = trayY + trayH + Math.min(82, (areaBot - (trayY + trayH)) * 0.52);
    const looseOrder = items.map((_, i) => items[(i + 1) % n]);

    looseOrder.forEach((item, idx) => {
      if (pz.placed.has(item.id)) return;
      const isDragging = drag && drag.kind === 'matchPiece' && drag.id === item.id && drag.moved;
      const cx = isDragging ? drag.x : trayX + stepX * (idx + 0.5) + getWobbleOffset(`piece:${item.id}`);
      const cy = isDragging ? drag.y : looseY + (pz.selected === item.id ? -14 : 0) + Math.sin(clock * 2.4 + idx) * 3;
      const spKey = MATCH_SPRITE[item.shape] || 'prop_star';
      const img = assets.get(spKey);
      const sz = slotR * (isDragging ? 2.2 : pz.selected === item.id ? 2.1 : 1.92);

      if (pz.selected === item.id || (activeHint && activeHint.pieceId === item.id && pz.selected !== item.id)) {
        drawHintRing(cx, cy, slotR * 1.12);
      }

      drawSpriteFit(ctx, img, cx, cy, sz, sz, {
        rot: isDragging ? Math.sin(clock * 10) * 0.08 : Math.sin(clock * 1.8 + idx) * 0.04,
      });

      if (!isDragging) {
        hitZones.push({
          x: cx - slotR * 1.4, y: cy - slotR * 1.4, w: slotR * 2.8, h: slotR * 2.8,
          kind: 'matchPiece', id: item.id, cx, cy, imgKey: spKey,
        });
      }
    });
  }

  // ---- 1B. Strategic Polyomino Packing (Caps 1 & 5 Tweens/Adults)
  function drawPolyBlock(x, y, size, piece, { badge = '', selected = false, conflict = false, alpha = 1 } = {}) {
    const pad = Math.max(1.5, size * 0.05);
    const bx = x + pad;
    const by = y + pad;
    const bw = size - pad * 2;
    const bh = size - pad * 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Glossy 3D gift block with warm satin ribbon cross
    roundRectPath(ctx, bx, by, bw, bh, Math.max(5, size * 0.14));
    ctx.fillStyle = piece.color;
    ctx.fill();

    // Satin ribbon cross
    ctx.fillStyle = piece.accent || '#fde047';
    ctx.fillRect(bx + bw * 0.39, by, bw * 0.22, bh);
    ctx.fillRect(bx, by + bh * 0.39, bw, bh * 0.22);

    // Top specular highlight bevel (gives genuine glossy 3D CGI toy depth!)
    const gloss = ctx.createLinearGradient(bx, by, bx, by + bh);
    gloss.addColorStop(0, 'rgba(255,255,255,0.36)');
    gloss.addColorStop(0.35, 'rgba(255,255,255,0.04)');
    gloss.addColorStop(0.8, 'rgba(0,0,0,0.08)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.28)');
    roundRectPath(ctx, bx, by, bw, bh, Math.max(5, size * 0.14));
    ctx.fillStyle = gloss;
    ctx.fill();

    ctx.strokeStyle = conflict ? '#ff8800' : selected ? '#fff59d' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = conflict || selected ? 3 : 1.5;
    ctx.stroke();

    if (badge) {
      drawBadge(x + size / 2, y + size / 2, Math.max(9, size * 0.3), badge, {
        bg: conflict ? '#9a3412' : '#1b140d',
        border: '#fde047',
        fontScale: 0.92,
      });
    }
    ctx.restore();
  }

  function drawPackPoly(st, pz) {
    const def = pz.def;
    const areaTop = st.portrait ? H * 0.38 : st.topBar + 10;
    const areaBot = H - st.bottomReserve;
    const areaH = Math.max(190, areaBot - areaTop);
    const unplaced = def.pieces.filter((p) => !pz.placements[p.id]);
    const dockCols = st.portrait ? Math.min(4, Math.max(3, Math.ceil(Math.max(1, unplaced.length) / 2))) : 2;
    const dockRows = st.portrait ? Math.max(1, Math.ceil(unplaced.length / dockCols)) : 3;

    const maxBoardW = st.portrait ? W - 36 : Math.min(310, W * 0.44);
    const dockSpaceH = st.portrait ? (dockRows === 2 ? 116 : 64) : 0;
    const maxBoardH = st.portrait ? Math.max(130, areaH - dockSpaceH - 22) : areaH * 0.88;
    const cell = Math.floor(Math.min(maxBoardW / def.cols, maxBoardH / def.rows, 46));
    const bw = cell * def.cols;
    const bh = cell * def.rows;
    const bx = st.portrait ? (W - bw) / 2 : W * 0.42 - bw / 2;
    const by = areaTop + 8;

    drawWoodBoardFrame(bx, by, bw, bh, { theme: def.trayTheme === 'sack' ? 'sack' : 'parquet' });

    const blockedSet = new Set((def.blocked || []).map(([c, r]) => `${c},${r}`));
    for (let r = 0; r < def.rows; r++) {
      for (let c = 0; c < def.cols; c++) {
        const tx = bx + c * cell;
        const ty = by + r * cell;
        const isEdge = c === 0 || c === def.cols - 1 || r === 0 || r === def.rows - 1;
        const isBlocked = blockedSet.has(`${c},${r}`);

        ctx.fillStyle = isBlocked
          ? '#374151'
          : def.rule === 'fragileEdge' && isEdge
            ? ((c + r) % 2 ? '#1d4ed8' : '#1e40af')
            : (c + r) % 2 ? '#8f592c' : '#7a4821';
        roundRectPath(ctx, tx + 1.5, ty + 1.5, cell - 3, cell - 3, 5);
        ctx.fill();

        if (isBlocked) {
          drawBadge(tx + cell / 2, ty + cell / 2, cell * 0.34, '🔩', { bg: '#78350f', border: '#fde047' });
        } else {
          hitZones.push({
            x: tx, y: ty, w: cell, h: cell,
            kind: 'polyCell', col: c, row: r, cx: tx + cell / 2, cy: ty + cell / 2,
          });
        }
      }
    }

    // Balance Scale glowing golden divider down the middle for Cap 1 Adults!
    if (def.rule === 'balance') {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, by - 4);
      ctx.lineTo(bx + bw / 2, by + bh + 4);
      ctx.stroke();
      ctx.restore();
    }

    // Draw placed polyominoes on the board
    const conflicts = new Set(pz.constraints.bellConflicts || []);
    for (const piece of def.pieces) {
      const pl = pz.placements[piece.id];
      if (!pl) continue;
      const cells = rotateCells(piece.cells, pl.rot);
      const wc = rotatedWeightCell(piece, pl.rot);
      const isConflict = conflicts.has(piece.id);
      const wobX = getWobbleOffset(`poly:${piece.id}`);
      cells.forEach(([dc, dr], i) => {
        const isWeight = wc && wc[0] === dc && wc[1] === dr;
        const badge = isWeight ? `⚖${piece.weight}` : piece.fragile && i === 1 ? '💎' : piece.bell && i === 0 ? '🔔' : (i === 0 ? piece.symbol : '');
        const px = bx + (pl.col + dc) * cell + wobX;
        const py = by + (pl.row + dr) * cell;
        drawPolyBlock(px, py, cell, piece, { badge, selected: pz.selected === piece.id, conflict: isConflict });
        hitZones.push({
          x: px, y: py, w: cell, h: cell,
          kind: 'polyPiece', id: piece.id, placed: true, cx: px + cell / 2, cy: py + cell / 2,
        });
      });
    }

    // Hint glowing cell overlay
    if (activeHint && activeHint.col !== undefined) {
      drawHintRing(bx + (activeHint.col + 0.5) * cell, by + (activeHint.row + 0.5) * cell, cell * 0.55);
    }

    // Docked unplaced pieces sitting neatly below the board (portrait) or beside (landscape)!
    const dockY = st.portrait ? by + bh + 16 : by + 6;
    const dockW = st.portrait ? Math.min(W - 22, 368) : 165;
    const dockX = st.portrait ? (W - dockW) / 2 : bx + bw + 20;
    const availDockH = st.portrait ? Math.max(54, areaBot - dockY - 4) : bh;
    const slotH = st.portrait ? Math.min(58, availDockH / dockRows) : 74;
    const slotW = dockW / dockCols;
    const mini = Math.max(10, Math.min(15, Math.floor((slotH - 10) / 3.2), Math.floor((slotW - 14) / 3.4)));

    unplaced.forEach((piece, idx) => {
      const rIdx = Math.floor(idx / dockCols);
      const cIdx = idx % dockCols;
      const cx = dockX + slotW * (cIdx + 0.5);
      const cy = dockY + slotH * (rIdx + 0.5);
      const rot = pz.rotations[piece.id] || 0;
      const cells = rotateCells(piece.cells, rot);
      const { w: pw, h: ph } = pieceBounds(cells);
      const isSel = pz.selected === piece.id;
      const wc = rotatedWeightCell(piece, rot);

      // Soft pill backdrop for each dock slot
      ctx.save();
      roundRectPath(ctx, cx - slotW * 0.45, cy - slotH * 0.44, slotW * 0.9, slotH * 0.88, 12);
      ctx.fillStyle = isSel ? 'rgba(253, 224, 71, 0.28)' : 'rgba(24, 12, 5, 0.52)';
      ctx.fill();
      ctx.strokeStyle = isSel ? '#fde047' : 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = isSel ? 2.5 : 1.2;
      ctx.stroke();
      ctx.restore();

      const ox = cx - (pw * mini) / 2;
      const oy = cy - (ph * mini) / 2;
      cells.forEach(([dc, dr], i) => {
        const isWeight = wc && wc[0] === dc && wc[1] === dr;
        const badge = isWeight ? `${piece.weight}` : piece.fragile && i === 1 ? '💎' : piece.bell && i === 0 ? '🔔' : '';
        drawPolyBlock(ox + dc * mini, oy + dr * mini, mini, piece, { badge, selected: isSel });
      });

      hitZones.push({
        x: cx - slotW * 0.48, y: cy - slotH * 0.48, w: slotW * 0.96, h: slotH * 0.96,
        kind: 'polyPiece', id: piece.id, placed: false, cx, cy,
      });
    });

    // Live floating drag ghost for polyominoes!
    if (drag && drag.kind === 'polyPiece' && drag.moved) {
      const piece = def.pieces.find((p) => p.id === drag.id);
      if (piece) {
        const rot = pz.rotations[piece.id] || 0;
        const cells = rotateCells(piece.cells, rot);
        const { w: pw, h: ph } = pieceBounds(cells);
        const gx = drag.x - (pw * cell) / 2;
        const gy = drag.y - (ph * cell) / 2 - 22;
        cells.forEach(([dc, dr]) => drawPolyBlock(gx + dc * cell, gy + dr * cell, cell, piece, { selected: true, alpha: 0.85 }));
      }
    }
  }

  // ---- 2A. Cap 2 Kids: Cookie Count 1-2-3 on Kitchen Table
  function drawTapCount(st, pz) {
    const areaTop = st.portrait ? H * 0.44 : st.topBar + 18;
    const areaBot = H - st.bottomReserve;
    const cx = W * 0.5;
    const cy = (areaTop + areaBot) * 0.5;
    const rx = Math.min(W * 0.43, 178);
    const ry = Math.min((areaBot - areaTop) * 0.44, 128);

    // Warm festive velvet holiday tablecloth oval on the oak kitchen table!
    ctx.save();
    ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
    ctx.shadowColor = 'rgba(20, 6, 2, 0.5)';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    const size = Math.min(104, rx * 0.58);
    pz.def.items.forEach((item, idx) => {
      if (pz.collected.has(item.id)) return;
      const ix = cx + (item.pos[0] / 1.8) * (rx * 0.84) + getWobbleOffset(item.id);
      const iy = cy + (item.pos[1] / 1.1) * (ry * 0.72) + Math.sin(clock * 2.5 + idx) * 4;
      const spKey = ITEM_SPRITE[item.kind] || 'prop_cookie';
      if (activeHint && activeHint.itemId === item.id) drawHintRing(ix, iy, size * 0.58);
      drawSpriteFit(ctx, assets.get(spKey), ix, iy, size, size, {
        rot: Math.sin(clock * 1.9 + idx) * 0.08,
      });
      hitZones.push({
        x: ix - size * 0.68, y: iy - size * 0.68, w: size * 1.36, h: size * 1.36,
        kind: 'tapItem', id: item.id, cx: ix, cy: iy, imgKey: spKey,
      });
    });
  }

  // ---- 2B. Cap 6 Kids: Size Seriation (Small -> Medium -> Big) + Giant Golden Star
  function drawSizeOrder(st, pz) {
    const areaTop = st.portrait ? H * 0.43 : st.topBar + 18;
    const areaBot = H - st.bottomReserve;
    const cx = W * 0.5;
    const cy = (areaTop + areaBot) * 0.5;
    const rw = Math.min(W - 36, 368);
    const rh = Math.min(areaBot - areaTop - 16, 255);

    drawWoodBoardFrame(cx - rw / 2, cy - rh / 2, rw, rh, { theme: 'sack' });

    // Glowing Giant Golden Star waiting in upper center!
    const sx = cx;
    const sy = cy - rh * 0.24 + Math.sin(clock * 3) * 4;
    const starSize = pz.starUnlocked ? 106 : 68;
    if (pz.starUnlocked || (activeHint && activeHint.itemId === 'star')) {
      drawHintRing(sx, sy, starSize * 0.62);
    }
    drawSpriteFit(ctx, assets.get('prop_star'), sx, sy, starSize, starSize, {
      alpha: pz.starUnlocked ? 1 : 0.48,
      rot: Math.sin(clock * 2) * 0.08,
    });
    hitZones.push({
      x: sx - 65, y: sy - 65, w: 130, h: 130,
      kind: 'tapItem', id: 'star', cx: sx, cy: sy, imgKey: 'prop_star',
    });

    // Three feast dishes lined clearly below by visual size (Small, Medium, Big — shuffled X positions!)
    const posX = [-0.32, 0.32, 0.0];
    const posY = [0.22, 0.22, 0.26];
    pz.def.sequence.forEach((seq, idx) => {
      if (pz.collected.has(seq.id)) return;
      const dx = cx + posX[idx] * rw + getWobbleOffset(seq.id);
      const dy = cy + posY[idx] * rh;
      const sz = 62 * seq.scale;
      const spKey = ITEM_SPRITE[seq.id] || 'prop_cupcake';
      if (activeHint && activeHint.itemId === seq.id) drawHintRing(dx, dy, sz * 0.65);
      drawSpriteFit(ctx, assets.get(spKey), dx, dy, sz, sz);
      hitZones.push({
        x: dx - Math.max(46, sz * 0.72), y: dy - Math.max(46, sz * 0.72),
        w: Math.max(92, sz * 1.44), h: Math.max(92, sz * 1.44),
        kind: 'tapItem', id: seq.id, cx: dx, cy: dy, imgKey: spKey,
      });
    });
  }

  // ---- 2C. Strategic Waxed-Floor Ice-Slider (Caps 2 & 6 Tweens/Adults)
  function drawIceSlide(st, pz) {
    const def = pz.def;
    const areaTop = st.portrait ? H * 0.38 : st.topBar + 10;
    const areaBot = H - st.bottomReserve;
    const areaH = Math.max(175, areaBot - areaTop);
    const maxW = st.portrait ? W - 36 : Math.min(305, W * 0.44);
    const cell = Math.floor(Math.min(maxW / def.cols, (areaH - 18) / def.rows, 56));
    const bw = cell * def.cols;
    const bh = cell * def.rows;
    const bx = st.portrait ? (W - bw) / 2 : W * 0.44 - bw / 2;
    const by = areaTop + (areaH - bh) * 0.5;

    drawWoodBoardFrame(bx, by, bw, bh, { theme: 'parquet' });

    const wallSet = new Set((def.walls || []).map(([c, r]) => `${c},${r}`));
    const rugSet = new Set((def.rugs || []).map(([c, r]) => `${c},${r}`));
    const creakyIdx = new Map((def.creaky || []).map(([c, r], i) => [`${c},${r}`, i]));
    const cellCenter = (c, r) => ({ x: bx + (c + 0.5) * cell, y: by + (r + 0.5) * cell });

    // Parquet floor tiles, brake rugs, creaky floorboards, and gift-crate obstacles
    for (let r = 0; r < def.rows; r++) {
      for (let c = 0; c < def.cols; c++) {
        const tx = bx + c * cell;
        const ty = by + r * cell;
        const key = `${c},${r}`;
        const isRug = rugSet.has(key);

        // Gleaming waxed parquet tile
        ctx.fillStyle = (c + r) % 2 === 0 ? '#a96e3b' : '#8d5629';
        roundRectPath(ctx, tx + 1.2, ty + 1.2, cell - 2.4, cell - 2.4, 4);
        ctx.fill();

        if (isRug) {
          // Plush crimson velvet brake rug with golden border!
          roundRectPath(ctx, tx + 4, ty + 4, cell - 8, cell - 8, 6);
          ctx.fillStyle = '#b91c1c';
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Creaky one-way plank!
        const ci = creakyIdx.get(key);
        if (ci !== undefined) {
          const popped = (pz.snap.creakyMask & (1 << ci)) !== 0;
          ctx.save();
          if (popped) {
            // Upright popped barrier plank with drop shadow
            ctx.fillStyle = '#451a03';
            ctx.shadowColor = 'rgba(0,0,0,0.6)';
            ctx.shadowBlur = 10;
            roundRectPath(ctx, tx + 5, ty + 3, cell - 10, cell - 6, 6);
            ctx.fill();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            drawBadge(tx + cell / 2, ty + cell / 2, cell * 0.28, '🚧', { bg: '#78350f', border: '#fde047' });
          } else {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.42)';
            roundRectPath(ctx, tx + 4, ty + 4, cell - 8, cell - 8, 5);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            drawBadge(tx + cell / 2, ty + cell / 2, cell * 0.24, '🪵', { bg: '#78350f', border: '#fde047' });
          }
          ctx.restore();
        }

        if (wallSet.has(key)) {
          const spKey = (c + r) % 2 === 0 ? 'prop_gift_red' : 'prop_gift_green';
          drawSpriteFit(ctx, assets.get(spKey), tx + cell / 2, ty + cell / 2 - 2, cell * 0.94, cell * 0.94);
        } else {
          hitZones.push({
            x: tx, y: ty, w: cell, h: cell,
            kind: 'slideCell', col: c, row: r, cx: tx + cell / 2, cy: ty + cell / 2,
          });
        }
      }
    }

    // Golden glowing slide trails (just like Print 3!)
    for (const tr of slideTrails) {
      if (tr.points.length < 2) continue;
      const alpha = Math.max(0, tr.life / tr.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 224, 102, ${alpha * 0.85})`;
      ctx.lineWidth = cell * 0.28;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      tr.points.forEach(([pc, pr], idx) => {
        const pt = cellCenter(pc, pr);
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Collectible cookies or banquet dishes
    const dishKeys = ['prop_cupcake', 'prop_pudding', 'prop_roast'];
    (def.targets || []).forEach(([tc, tr], idx) => {
      if ((pz.snap.targetMask & (1 << idx)) !== 0) return;
      const pt = cellCenter(tc, tr);
      const spKey = def.theme === 'banquet' ? dishKeys[idx % dishKeys.length] : 'prop_cookie';
      drawSpriteFit(ctx, assets.get(spKey), pt.x, pt.y + Math.sin(clock * 3 + idx) * 2, cell * 0.86, cell * 0.86);
    });

    // Golden Exit Star Goal Pad
    const ep = cellCenter(def.exit[0], def.exit[1]);
    const unlocked = pz.snap.targetMask === pz.parsed.fullTargetMask;
    ctx.save();
    const eg = ctx.createRadialGradient(ep.x, ep.y, 4, ep.x, ep.y, cell * 0.56);
    eg.addColorStop(0, unlocked ? 'rgba(255, 232, 105, 0.92)' : 'rgba(255, 210, 80, 0.45)');
    eg.addColorStop(1, 'rgba(255, 210, 80, 0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, cell * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawSpriteFit(ctx, assets.get('prop_star'), ep.x, ep.y, cell * (unlocked ? 0.92 : 0.68), cell * (unlocked ? 0.92 : 0.68), {
      alpha: unlocked ? 1 : 0.55,
      rot: unlocked ? Math.sin(clock * 3) * 0.12 : 0,
    });

    // Hint indicator on board
    if (activeHint && activeHint.dir) {
      const aPos = activeHint.actor === 'max' ? pz.snap.max : pz.snap.grinch;
      const dd = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[activeHint.dir];
      const hc = cellCenter(
        Math.max(0, Math.min(def.cols - 1, aPos[0] + dd[0])),
        Math.max(0, Math.min(def.rows - 1, aPos[1] + dd[1]))
      );
      drawHintRing(hc.x, hc.y, cell * 0.45);
    }

    // Smoothly sliding Grinch & Max portrait tokens!
    const drawActorToken = (who, gridPos) => {
      const target = cellCenter(gridPos[0], gridPos[1]);
      if (!actorAnim[who]) actorAnim[who] = { x: target.x, y: target.y };
      actorAnim[who].x += (target.x - actorAnim[who].x) * 0.28;
      actorAnim[who].y += (target.y - actorAnim[who].y) * 0.28;
      const ax = actorAnim[who].x;
      const ay = actorAnim[who].y;
      const r = cell * 0.44;
      const isActive = pz.activeActor === who;

      ctx.save();
      if (isActive) {
        ctx.strokeStyle = '#fff59d';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(ax, ay, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.fillStyle = who === 'grinch' ? '#14532d' : '#78350f';
      ctx.fill();
      ctx.save();
      ctx.clip();
      const im = assets.get(who === 'grinch' ? 'grinch_scheming' : 'max_sit');
      if (im) {
        const s = r * 2.55;
        ctx.drawImage(im, ax - s * 0.48, ay - s * 0.42, s, s * (im.naturalHeight / im.naturalWidth));
      }
      ctx.restore();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      hitZones.push({
        x: ax - r * 1.15, y: ay - r * 1.15, w: r * 2.3, h: r * 2.3,
        kind: 'selectActor', actor: who, cx: ax, cy: ay,
      });
    };

    drawActorToken('grinch', pz.snap.grinch);
    if (pz.snap.max) drawActorToken('max', pz.snap.max);
  }

  /** Draws the glowing plush velvet Magic Santa Sack for Cap 3 Kids (colorSort)! */
  function drawGlowingMagicSack(sx, sy, sz, colorKey, remaining, totalInRound) {
    const pal = BULB_PALETTE[colorKey] || BULB_PALETTE.gold;
    const symMap = { red: '★', gold: '☀', blue: '❄' };
    const sym = symMap[colorKey] || '★';
    const bounce = 1 + sackPulse * 0.22 + Math.sin(clock * 3.8) * 0.035;
    const sway = Math.sin(clock * 2.1) * 0.055;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sway);
    ctx.scale(bounce, 2 - bounce * 0.96);

    // 1. Radiant pulsing aura in the EXACT target color so 3-4yo immediately see the target!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloR = sz * (1.28 + Math.sin(clock * 5.2) * 0.12);
    const halo = ctx.createRadialGradient(0, 6, sz * 0.15, 0, 6, haloR);
    halo.addColorStop(0, pal.glow);
    halo.addColorStop(0.55, pal.glow.replace(/0\.\d+\)/, '0.32)'));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 6, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Gathered ruffled plush crimson velvet sack neck at top
    ctx.save();
    ctx.shadowColor = 'rgba(20, 4, 4, 0.55)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 7;

    const neckG = ctx.createLinearGradient(-sz * 0.35, -sz * 0.72, sz * 0.35, -sz * 0.35);
    neckG.addColorStop(0, '#dc2626');
    neckG.addColorStop(0.5, '#991b1b');
    neckG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = neckG;
    ctx.beginPath();
    ctx.moveTo(-sz * 0.24, -sz * 0.38);
    ctx.quadraticCurveTo(-sz * 0.42, -sz * 0.66, -sz * 0.16, -sz * 0.72);
    ctx.quadraticCurveTo(0, -sz * 0.62, sz * 0.16, -sz * 0.72);
    ctx.quadraticCurveTo(sz * 0.42, -sz * 0.66, sz * 0.24, -sz * 0.38);
    ctx.closePath();
    ctx.fill();

    // 3. Plump 3D-shaded crimson velvet sack belly glowing warmly with target color rim light!
    const bellyG = ctx.createRadialGradient(-sz * 0.18, -sz * 0.06, sz * 0.08, 0, sz * 0.1, sz * 0.68);
    bellyG.addColorStop(0, '#ef4444');
    bellyG.addColorStop(0.55, '#b91c1c');
    bellyG.addColorStop(1, '#580a10');
    ctx.fillStyle = bellyG;
    ctx.beginPath();
    ctx.moveTo(-sz * 0.25, -sz * 0.38);
    ctx.bezierCurveTo(-sz * 0.66, -sz * 0.16, -sz * 0.64, sz * 0.54, 0, sz * 0.58);
    ctx.bezierCurveTo(sz * 0.64, sz * 0.54, sz * 0.66, -sz * 0.16, sz * 0.25, -sz * 0.38);
    ctx.closePath();
    ctx.fill();

    // Illuminated colored magic outline around the sack!
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = pal.lit;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // 4. Gleaming golden drawstring rope + bow tied at the sack neck!
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-sz * 0.27, -sz * 0.37);
    ctx.quadraticCurveTo(0, -sz * 0.3, sz * 0.27, -sz * 0.37);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, -sz * 0.34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Big glowing target-color crystal emblem shining right on the front of the sack!
    const br = sz * 0.31;
    const orbG = ctx.createRadialGradient(-br * 0.28, sz * 0.08 - br * 0.28, br * 0.1, 0, sz * 0.08, br);
    orbG.addColorStop(0, '#ffffff');
    orbG.addColorStop(0.38, pal.lit);
    orbG.addColorStop(1, '#201008');
    ctx.fillStyle = orbG;
    ctx.beginPath();
    ctx.arc(0, sz * 0.08, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9d6';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    drawVectorSymbol(0, sz * 0.08, br * 0.92, sym);

    // 6. Small glowing pips under the emblem showing how many bulbs of this color remain!
    const collectedInRound = Math.max(0, totalInRound - remaining);
    for (let i = 0; i < totalInRound; i++) {
      const px = (i - (totalInRound - 1) / 2) * 14;
      const py = sz * 0.45;
      ctx.fillStyle = i < collectedInRound ? pal.lit : 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    hitZones.push({
      x: sx - sz * 0.72, y: sy - sz * 0.8, w: sz * 1.44, h: sz * 1.5,
      kind: 'tapSack', cx: sx, cy: sy,
    });
  }

  // ---- 3. Cap 3: Glowing Glass Bulbs & Golden Circuit Wires on the CGI Christmas Tree!
  function drawLightsTree(st, pz) {
    const def = pz.def;
    const areaTop = st.topBar + (st.portrait ? 54 : 16);
    const areaBot = H - st.bottomReserve;
    const cx = W * 0.5;
    const cy = (areaTop + areaBot) * 0.52;
    const scaleX = Math.min(W * 0.27, (areaBot - areaTop) * 0.34);
    const scaleY = (areaBot - areaTop) * 0.3;

    const bulbPos = (b) => ({ x: cx + b.x * scaleX, y: cy - b.y * scaleY });

    // In Cap 3 Kids (colorSort), draw the GLOWING MAGIC SANTA SACK right beside the tree!
    const isKids = def.kind === 'colorSort';
    let sackPos = null;
    if (isKids && activePuzzle && activePuzzle.currentColor) {
      const targetColor = activePuzzle.currentColor();
      if (targetColor) {
        const sackSz = st.portrait ? Math.min(58, W * 0.145) : Math.min(72, H * 0.13);
        const sx = st.portrait
          ? W - sackSz * 1.15
          : Math.min(W - sackSz * 1.35, cx + scaleX * 1.48);
        const sy = st.portrait
          ? areaTop + sackSz * 1.05
          : areaTop + sackSz * 1.35;
        sackPos = { x: sx, y: sy };
        const totalInRound = def.bulbs.filter((b) => b.color === targetColor).length;
        const remaining = def.bulbs.filter((b, i) => b.color === targetColor && !pz.off.has(i)).length;
        drawGlowingMagicSack(sx, sy, sackSz, targetColor, remaining, totalInRound);
      }
    }

    // Golden braided circuit wires!
    const masterSet = new Set((def.masterEdges || []).map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
    for (const [u, v] of def.edges || []) {
      const p1 = bulbPos(def.bulbs[u]);
      const p2 = bulbPos(def.bulbs[v]);
      const isMaster = masterSet.has(`${Math.min(u, v)}-${Math.max(u, v)}`);
      ctx.save();
      ctx.strokeStyle = isMaster ? '#fff59d' : '#f59e0b';
      ctx.lineWidth = isMaster ? 5.5 : 3.2;
      ctx.shadowColor = isMaster ? '#fde047' : 'rgba(245,158,11,0.5)';
      ctx.shadowBlur = isMaster ? 14 : 6;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      if (isMaster) {
        ctx.quadraticCurveTo((p1.x + p2.x) * 0.5 + (p2.x > p1.x ? 26 : -26), (p1.y + p2.y) * 0.5, p2.x, p2.y);
      } else {
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    const r = isKids ? 28 : (def.bulbs.length > 8 ? 22 : 26);

    def.bulbs.forEach((b, idx) => {
      const pt = bulbPos(b);
      const bx = pt.x + getWobbleOffset(`bulb:${idx}`);
      const by = pt.y;
      const pal = BULB_PALETTE[b.color] || BULB_PALETTE.gold;
      const lit = isKids ? !pz.off.has(idx) : activePuzzle.isLit(idx);

      if (activeHint && activeHint.bulbIndex === idx) drawHintRing(bx, by, r * 1.4);

      // Radiant additive bokeh halo when lit!
      if (lit) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tw = 0.92 + Math.sin(clock * 4 + idx * 0.9) * 0.14;
        const g = ctx.createRadialGradient(bx, by, r * 0.2, bx, by, r * 2.5 * tw);
        g.addColorStop(0, pal.glow);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, r * 2.5 * tw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Metallic brass screw cap on top of bulb
      ctx.fillStyle = '#d97706';
      roundRectPath(ctx, bx - r * 0.34, by - r * 1.22, r * 0.68, r * 0.36, 4);
      ctx.fill();

      // Glossy spherical glass bulb
      const orbG = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
      orbG.addColorStop(0, lit ? '#ffffff' : '#64748b');
      orbG.addColorStop(0.35, lit ? pal.lit : pal.off);
      orbG.addColorStop(1, lit ? '#221008' : '#0f172a');
      ctx.fillStyle = orbG;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lit ? '#fff9d6' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = lit ? 2.6 : 1.5;
      ctx.stroke();

      // Crisp centered colorblind-safe vector symbol badge on every glass bulb!
      if (lit || !isKids) {
        ctx.save();
        if (!lit) ctx.globalAlpha = 0.42;
        if (!drawVectorSymbol(bx, by, r * 0.82, b.symbol)) {
          ctx.fillStyle = lit ? '#18100a' : 'rgba(255,255,255,0.45)';
          ctx.font = `bold ${Math.round(r * 0.85)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.symbol, bx, by + 1);
        }
        ctx.restore();
      }

      const hitR = r * (isKids ? 1.55 : 1.3);
      hitZones.push({
        x: bx - hitR, y: by - hitR, w: hitR * 2, h: hitR * 2,
        kind: 'bulb', index: idx, cx: bx, cy: by,
        orbColor: pal.lit,
        targetPos: sackPos,
      });
    });
  }

  // ---- 4. Cap 4: Knitted CGI Stockings Hanging Below the Oak Fireplace Mantel!
  function drawStockingsMantel(st, pz) {
    const mantelY = st.portrait ? H * 0.445 : H * 0.44;
    const areaW = Math.min(W - 24, st.portrait ? 378 : 480);
    const startX = (W - areaW) / 2;

    if (pz.kind === 'pairsAndPattern') {
      if (pz.stage === 'pairs') {
        const cards = pz.def.pairCards;
        const step = areaW / cards.length;
        const sh = Math.min(138, step * 1.45);
        cards.forEach((code, idx) => {
          if (pz.matched.has(idx)) return;
          const cx = startX + step * (idx + 0.5) + getWobbleOffset(`st:${idx}`);
          const isSel = pz.selectedIdx === idx;
          const cy = mantelY + sh * 0.54 + (isSel ? -12 : 0);
          if (isSel || (activeHint && activeHint.indices && activeHint.indices.includes(idx))) {
            drawHintRing(cx, cy, sh * 0.45);
          }
          drawSpriteFit(ctx, assets.get(`stocking_${code}`), cx, cy, step * 0.9, sh, {
            scale: isSel ? 1.12 : 1,
            rot: Math.sin(clock * 2 + idx) * 0.05,
          });
          hitZones.push({
            x: cx - step * 0.55, y: cy - sh * 0.58, w: step * 1.1, h: sh * 1.16,
            kind: 'stockingSlot', index: idx, cx, cy, imgKey: `stocking_${code}`,
          });
        });
        return;
      }

      // Stage 2: ABAB sequence row along the mantel + 2 giant choice stockings below!
      const step = areaW / 4;
      const sh = Math.min(115, step * 1.3);
      pz.def.abab.row.forEach((code, idx) => {
        const cx = startX + step * (idx + 0.5);
        drawSpriteFit(ctx, assets.get(`stocking_${code}`), cx, mantelY + sh * 0.54, step * 0.88, sh, {
          rot: Math.sin(clock * 2 + idx) * 0.04,
        });
      });
      // Glowing "?" target slot on hook #4
      const qx = startX + step * 3.5;
      const qy = mantelY + sh * 0.52;
      drawHintRing(qx, qy, 34);
      drawBadge(qx, qy, 28, '?', { bg: '#7c2d12', border: '#fde047', fontScale: 1.25 });

      const choiceY = mantelY + sh + 78;
      pz.def.abab.choices.forEach((code, cIdx) => {
        const cx = W * 0.5 + (cIdx === 0 ? -76 : 76) + getWobbleOffset(`st:${cIdx}`);
        if (activeHint && activeHint.choiceIndex === cIdx) drawHintRing(cx, choiceY, 54);
        drawSpriteFit(ctx, assets.get(`stocking_${code}`), cx, choiceY, 108, 128, { scale: 1.05 });
        hitZones.push({
          x: cx - 64, y: choiceY - 68, w: 128, h: 136,
          kind: 'stockingSlot', index: cIdx, cx, cy: choiceY, imgKey: `stocking_${code}`,
        });
      });
      return;
    }

    // Strategic Deduction / Zebra Mantel (4 or 5 numbered brass hooks!)
    const n = pz.order.length;
    const step = areaW / n;
    const sh = Math.min(134, step * 1.55);

    pz.order.forEach((code, idx) => {
      const cx = startX + step * (idx + 0.5);
      const isSel = pz.selectedHook === idx;
      const cy = mantelY + sh * 0.58 + (isSel ? -12 : 0);

      // Brass hook number medallion right along the carved oak mantel edge
      drawBadge(cx, mantelY - 4, 15, `#${idx + 1}`, {
        bg: isSel ? '#166534' : '#1b140d',
        border: '#fde047',
        fontScale: 0.92,
      });

      if (isSel || (activeHint && activeHint.hooks && activeHint.hooks.includes(idx))) {
        drawHintRing(cx, cy, step * 0.48);
      }

      drawSpriteFit(ctx, assets.get(`stocking_${code}`), cx, cy, step * 0.94, sh, {
        scale: isSel ? 1.12 : 1,
        rot: Math.sin(clock * 2.1 + idx) * 0.045,
      });

      hitZones.push({
        x: cx - step * 0.5, y: mantelY - 16, w: step, h: sh + 34,
        kind: 'stockingHook', index: idx, cx, cy,
      });
    });
  }

  // =========================================================================
  // FOREGROUND SNOW, FLIGHTS & SPARKLES
  // =========================================================================

  function drawOverlayFx(dt) {
    // Arcing item flights (e.g., cookie flying joyfully into the red sack!)
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t += dt;
      const u = Math.min(1, f.t / f.dur);
      const ease = 1 - Math.pow(1 - u, 3);
      const x = f.sx + (f.ex - f.sx) * ease;
      const y = f.sy + (f.ey - f.sy) * ease - Math.sin(u * Math.PI) * 95;
      trailSpark(x, y);
      if (f.orbColor) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = Math.max(8, f.size * (0.45 - u * 0.15));
        const g = ctx.createRadialGradient(x, y, 2, x, y, rad * 1.9);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, f.orbColor);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, rad * 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        drawSpriteFit(ctx, assets.get(f.imgKey), x, y, f.size, f.size, {
          scale: 1 - u * 0.45,
          rot: u * 0.6,
        });
      }
      if (u >= 1) flights.splice(i, 1);
    }

    // Soft multi-depth snowflakes
    ctx.save();
    for (const f of snow) {
      f.y += f.vy * dt;
      if (f.y > 1.04) {
        f.y = -0.04;
        f.x = Math.random();
      }
      const sx = (f.x + Math.sin(clock * 0.85 + f.phase) * 0.015) * W;
      const sy = f.y * H;
      ctx.fillStyle = `rgba(255, 252, 240, ${f.alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Magic golden sparkles & confetti burst particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparks) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += 290 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const frac = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = frac;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * frac, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // POINTER INPUT (TAP, LIVE MAGIC-TRAIL DRAG, AND SWIPE)
  // =========================================================================

  function hitAt(x, y) {
    // Search gameplay pieces top-down first so puzzles always win tap priority!
    for (let i = hitZones.length - 1; i >= 0; i--) {
      const z = hitZones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    // Fall back to tapping Grinch or Max directly for playful reactions!
    for (let i = charZones.length - 1; i >= 0; i--) {
      const z = charZones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  }

  function clientPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const pt = clientPos(e);
    grinchState.lookX = ((pt.x / Math.max(1, W)) - 0.5) * 2;
    grinchState.lookY = ((pt.y / Math.max(1, H)) - 0.5) * 2;
    const hit = hitAt(pt.x, pt.y);
    drag = {
      hit,
      kind: hit ? hit.kind : null,
      id: hit ? hit.id : null,
      imgKey: hit ? hit.imgKey : null,
      x: pt.x,
      y: pt.y,
      startX: pt.x,
      startY: pt.y,
      moved: false,
    };
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = clientPos(e);
    grinchState.lookX = ((pt.x / Math.max(1, W)) - 0.5) * 2;
    grinchState.lookY = ((pt.y / Math.max(1, H)) - 0.5) * 2;
    if (!drag) return;
    drag.x = pt.x;
    drag.y = pt.y;
    if (Math.hypot(pt.x - drag.startX, pt.y - drag.startY) > 16) {
      drag.moved = true;
      if (drag.kind === 'matchPiece' || drag.kind === 'polyPiece') {
        trailSpark(pt.x, pt.y);
      }
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const pt = clientPos(e);
    const cur = drag;
    drag = null;

    const dx = pt.x - cur.startX;
    const dy = pt.y - cur.startY;
    const dist = Math.hypot(dx, dy);

    if (dist > 28) {
      // Check drag-and-drop match onto glowing silhouette slot!
      if (cur.kind === 'matchPiece') {
        const dropZone = hitZones.find((z) => z.kind === 'matchSlot' && pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h);
        if (dropZone) {
          onInteract({ kind: 'matchDrop', pieceId: cur.id, slotId: dropZone.id, object: { id: `slot:${dropZone.id}`, cx: dropZone.cx, cy: dropZone.cy } });
          return;
        }
      }
      if (cur.kind === 'polyPiece') {
        const dropCell = hitZones.find((z) => z.kind === 'polyCell' && pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h);
        if (dropCell) {
          onInteract({ kind: 'polyDrop', pieceId: cur.id, col: dropCell.col, row: dropCell.row, object: { id: `poly:${cur.id}`, cx: dropCell.cx, cy: dropCell.cy } });
          return;
        }
      }
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      onSwipe(dir);
      return;
    }

    const hit = hitAt(pt.x, pt.y) || cur.hit;
    if (hit) {
      const objId =
        hit.kind === 'matchSlot' ? `slot:${hit.id}`
        : hit.kind === 'matchPiece' ? `piece:${hit.id}`
        : hit.kind === 'polyPiece' ? `poly:${hit.id}`
        : hit.kind === 'bulb' ? `bulb:${hit.index}`
        : hit.kind === 'stockingSlot' ? `st:${hit.index}`
        : hit.id;
      onInteract({ ...hit, object: { id: objId, cx: hit.cx, cy: hit.cy, imgKey: hit.imgKey, orbColor: hit.orbColor, targetPos: hit.targetPos } });
    }
  });

  // =========================================================================
  // MAIN 60–120 FPS LOOP
  // =========================================================================

  let rafId = 0;
  let lastTime = 0;
  let running = false;

  function renderFrame(dt) {
    clock += dt;

    // Smooth pointer tracking + low-pass voice envelope + elastic spring physics for Grinch & Max!
    const follow = Math.min(1, dt * 7);
    grinchState.smoothLookX += (grinchState.lookX - grinchState.smoothLookX) * follow;
    grinchState.smoothLookY += (grinchState.lookY - grinchState.smoothLookY) * follow;
    const voiceTarget = grinchState.speaking ? Math.max(0.25, grinchState.voiceEnergy) : 0;
    grinchState.smoothVoice += (voiceTarget - grinchState.smoothVoice) * Math.min(1, dt * 5.5);

    if (grinchState.cheerPulse > 0) grinchState.cheerPulse = Math.max(0, grinchState.cheerPulse - dt);
    if (grinchState.shakeT > 0) grinchState.shakeT = Math.max(0, grinchState.shakeT - dt);
    grinchState.impulseX *= Math.pow(0.06, dt);
    grinchState.impulseRot *= Math.pow(0.06, dt);
    grinchState.squash *= Math.pow(0.02, dt);

    // Parabolic Grinch jump physics
    if (grinchState.hopY > 0 || grinchState.hopVy !== 0) {
      grinchState.hopY += grinchState.hopVy * dt;
      grinchState.hopVy -= 920 * dt;
      if (grinchState.hopY <= 0) {
        grinchState.hopY = 0;
        grinchState.hopVy = 0;
        grinchState.squash = 0.72;
      }
    }

    // Parabolic Max jump physics + charming periodic idle puppy micro-hops!
    if (maxState.excited > 0) maxState.excited = Math.max(0, maxState.excited - dt);
    maxState.impulseX *= Math.pow(0.06, dt);
    maxState.squash *= Math.pow(0.02, dt);

    maxState.idleHopTimer -= dt;
    if (maxState.idleHopTimer <= 0 && maxState.hopY === 0) {
      maxState.hopVy = sceneMode === 'banquet' ? 245 : 185;
      maxState.squash = 0.45;
      maxState.idleHopTimer = (sceneMode === 'banquet' ? 1.8 : 2.9) + Math.random() * 1.5;
    }
    if (maxState.hopY > 0 || maxState.hopVy !== 0) {
      maxState.hopY += maxState.hopVy * dt;
      maxState.hopVy -= 980 * dt;
      if (maxState.hopY <= 0) {
        maxState.hopY = 0;
        maxState.hopVy = 0;
        maxState.squash = 0.8;
      }
    }

    if (sackPulse > 0) sackPulse = Math.max(0, sackPulse - dt * 2.6);

    for (const [k, w] of wobbles.entries()) {
      w.t -= dt;
      if (w.t <= 0) wobbles.delete(k);
    }
    for (let i = slideTrails.length - 1; i >= 0; i--) {
      slideTrails[i].life -= dt;
      if (slideTrails[i].life <= 0) slideTrails.splice(i, 1);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const st = getStage();
    drawSceneAndCharacters(st);
    drawBoard(st);
    drawOverlayFx(dt);
  }

  function step(now) {
    if (!running) return;
    rafId = requestAnimationFrame(step);
    resize(false);

    const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    const p = perf.sample(rawDt);
    if (p.changed) {
      dpr = p.dpr;
      resize(true);
    }
    renderFrame(dt);
  }

  function start() {
    if (running) return;
    resize(true);
    running = true;
    lastTime = 0;
    rafId = requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  // ---- Compatible Facade API for main.js (with living reaction impulses!)
  const grinch = {
    setMood(m, boost = 0) {
      grinchState.mood = m;
      if (boost > 0) {
        grinchState.cheerPulse = Math.max(grinchState.cheerPulse, boost);
        if (m === 'happy' || m === 'cheer') {
          grinchState.hopVy = Math.max(grinchState.hopVy, 220);
        }
      }
      if (m === 'giggle' || m === 'nudge') {
        grinchState.shakeT = 0.55;
        grinchState.squash = 0.65;
      }
    },
    react(kind, payload = null) {
      if (kind === 'cheer' || kind === 'tap') {
        grinchState.cheerPulse = Math.max(grinchState.cheerPulse, 1.05);
        grinchState.hopVy = 265;
        grinchState.squash = 0.55;
      } else if (kind === 'nudge') {
        grinchState.shakeT = 0.55;
        grinchState.squash = 0.7;
      } else if (kind === 'slide') {
        const dx = payload === 'right' ? 1 : payload === 'left' ? -1 : 0;
        const dy = payload === 'up' ? 1 : 0;
        grinchState.impulseX = dx * 22;
        grinchState.impulseRot = dx * 0.16;
        if (dy) grinchState.hopVy = 165;
        maxState.impulseX = dx * 16;
      }
    },
    setSpeaking(flag) { grinchState.speaking = !!flag; },
    setVoiceEnergy(v) { grinchState.voiceEnergy = Math.max(0, Math.min(1, v || 0)); },
    setHoldingCookie(flag) { grinchState.holdingCookie = !!flag; },
    setSantaHat(flag) { grinchState.santaHat = !!flag; },
    setHeartSize(n) { grinchState.heartSize = Math.max(0, Math.min(3, n)); },
  };

  const max = {
    bounce(dur = 1.4) {
      maxState.excited = Math.max(maxState.excited, dur);
      maxState.hopVy = Math.max(maxState.hopVy, 260);
      maxState.squash = 0.6;
    },
  };

  const room = {
    burst(nx, ny, _nz, opts = {}) {
      // Accept either pixel coordinates (> 10) or normalized scene-center bursts
      const px = Math.abs(nx) > 10 ? nx : W * 0.5 + nx * 80;
      const py = Math.abs(ny) > 10 ? ny : H * 0.48 - ny * 40;
      burst(px, py, { count: opts.count || 28, spread: 240 });
    },
    pulseSack(hex) {
      sackPulse = 1;
      if (hex) sackTint = typeof hex === 'number' ? `#${hex.toString(16).padStart(6, '0')}` : hex;
      burst(W * 0.84, H * 0.36, { count: 22, spread: 160 });
    },
    setSackColor(hex) {
      sackTint = typeof hex === 'number' ? `#${hex.toString(16).padStart(6, '0')}` : hex;
    },
  };

  const board = {
    mount(puzzle, mode) {
      activePuzzle = puzzle;
      activeMode = mode || 'kids';
      activeHint = null;
      wobbles.clear();
      flights = [];
      slideTrails = [];
      actorAnim = { grinch: null, max: null };
    },
    syncVisuals() { /* immediate-mode 60 FPS canvas reads live state directly */ },
    highlightHint(hint) { activeHint = hint; },
    wobble(obj) {
      if (obj && obj.id) wobbles.set(obj.id, { t: 0.42 });
    },
    triggerBurstOnObject(obj, color = null) {
      const cx = obj && obj.cx !== undefined ? obj.cx : W * 0.5;
      const cy = obj && obj.cy !== undefined ? obj.cy : H * 0.55;
      const destX = obj && obj.targetPos ? obj.targetPos.x : W * 0.84;
      const destY = obj && obj.targetPos ? obj.targetPos.y : H * 0.36;
      burst(cx, cy, { count: 26, color: typeof color === 'number' ? `#${color.toString(16).padStart(6, '0')}` : color });
      if (obj && obj.orbColor) {
        addFlight(null, cx, cy, destX, destY, 34, obj.orbColor);
      } else if (obj && obj.imgKey) {
        addFlight(obj.imgKey, cx, cy, destX, destY, 76);
      }
    },
    addSlideTrail(path) {
      if (path && path.length >= 2) slideTrails.push({ points: path, life: 0.55, maxLife: 0.55 });
    },
    get interactables() { return hitZones; },
  };

  return {
    grinch,
    max,
    room,
    board,
    tier,
    perf,
    assets,
    setSceneMode(m) { sceneMode = m; },
    resize,
    start,
    stop,
    renderFrame,
    get drawCalls() { return 1; },
  };
}
