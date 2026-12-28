// Display tiering, responsive FOV, and a live 60 FPS frame-budget monitor.
// Pure math functions are exported so Node tests can verify mobile bounds.

export const DESIGN_ASPECT = 9 / 16;
export const MAX_FOV = 64;
export const MIN_FOV = 36;

export const TIERS = [
  { name: 'phone',   maxPixelRatio: 1.35, snowCount: 140, sparkleCount: 90,  antialias: true,  shadows: false, quality: 0 },
  { name: 'tablet',  maxPixelRatio: 1.6,  snowCount: 200, sparkleCount: 120, antialias: true,  shadows: false, quality: 1 },
  { name: 'desktop', maxPixelRatio: 2.0,  snowCount: 280, sparkleCount: 160, antialias: true,  shadows: true,  quality: 2 },
];

/**
 * Classifies the host device before the first frame renders.
 * Starting phones at a sustainable DPR keeps frame times under 16.6 ms from frame 1.
 */
export function deviceTier({ coarse = false, minSide = 1280, cores = 8 } = {}) {
  if (coarse && minSide <= 560) return 0;
  if (coarse || cores <= 2) return 1;
  return 2;
}

export function readDevice(g = globalThis) {
  const coarse = !!(g.matchMedia && g.matchMedia('(hover: none) and (pointer: coarse)').matches);
  const minSide = Math.min(g.innerWidth || 1280, g.innerHeight || 720);
  const cores = (g.navigator && g.navigator.hardwareConcurrency) || 8;
  return TIERS[deviceTier({ coarse, minSide, cores })];
}

/**
 * Computes a comfortable vertical FOV for both portrait phones and wide desktops.
 * Portrait needs slightly wider vertical headroom for the Grinch + tabletop stack;
 * landscape keeps a cinematic tabletop framing without clipping the edges.
 */
export function fovForAspect(aspect) {
  if (!(aspect > 0)) return 46;
  if (aspect < 0.72) {
    // Tall portrait phone (e.g. 9:19.5): widen slightly so both board and Grinch breathe.
    const t = Math.min(1, (0.72 - aspect) / 0.3);
    return Math.min(MAX_FOV, 48 + t * 11);
  }
  if (aspect < 1.15) {
    return 46;
  }
  return Math.max(MIN_FOV, 40);
}

/**
 * Rolling frame-time tracker that gently trims DPR if frames exceed the 60 FPS budget.
 * Never oscillates: requires sustained pressure before stepping down and sustained headroom to climb back.
 */
export function createPerfGuard(initialDpr, minDpr = 1.0) {
  let dpr = Math.max(minDpr, initialDpr);
  const maxDpr = dpr;
  let avgMs = 16.0;
  let slowStreak = 0;
  let fastStreak = 0;
  let fps = 60;

  function sample(dtSec) {
    if (!(dtSec > 0 && dtSec < 0.5)) return { dpr, fps, changed: false };
    const ms = dtSec * 1000;
    avgMs = avgMs * 0.9 + ms * 0.1;
    fps = Math.round(1000 / Math.max(4, avgMs));

    let changed = false;
    if (avgMs > 18.8) {
      slowStreak++;
      fastStreak = 0;
      if (slowStreak >= 35 && dpr > minDpr + 0.04) {
        dpr = Math.max(minDpr, Number((dpr - 0.15).toFixed(2)));
        slowStreak = 0;
        changed = true;
      }
    } else if (avgMs < 13.5) {
      fastStreak++;
      slowStreak = 0;
      if (fastStreak >= 120 && dpr < maxDpr - 0.04) {
        dpr = Math.min(maxDpr, Number((dpr + 0.1).toFixed(2)));
        fastStreak = 0;
        changed = true;
      }
    } else {
      slowStreak = Math.max(0, slowStreak - 1);
    }
    return { dpr, fps, changed };
  }

  return {
    sample,
    get dpr() { return dpr; },
    get fps() { return fps; },
    get avgMs() { return avgMs; },
  };
}
