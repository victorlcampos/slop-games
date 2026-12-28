// Family 3A Puzzle Engine: The 3D Tree of Lights.
// Supports preschool color+symbol sorting (Cap 3 Kids) and wired Lights-Out circuits
// with exact BFS minimal-click solver (Cap 3 Tweens & Adults).

export function createLightsPuzzle(def) {
  if (def.kind === 'colorSort') return createColorSortPuzzle(def);
  return createLightsOutPuzzle(def);
}

// ------------------------------------------------ Cap 3 Kids: Color + Symbol Sort

function createColorSortPuzzle(def) {
  const state = {
    family: 'lights',
    kind: 'colorSort',
    def,
    round: 0,
    off: new Set(),
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function currentColor() {
    return def.rounds[state.round] || null;
  }

  function tapBulb(index) {
    if (state.won) return { ok: false };
    const bulb = def.bulbs[index];
    if (!bulb || state.off.has(index)) return { ok: false };
    state.moves++;
    const target = currentColor();
    if (bulb.color === target) {
      state.off.add(index);
      const remainingInRound = def.bulbs.some((b, i) => b.color === target && !state.off.has(i));
      let roundCleared = false;
      if (!remainingInRound) {
        roundCleared = true;
        state.round++;
        if (state.round >= def.rounds.length) state.won = true;
      }
      return { ok: true, index, color: target, roundCleared, nextColor: currentColor(), won: state.won };
    }
    return { ok: false, wrongColor: bulb.color, expectedColor: target, index };
  }

  function getHint() {
    const target = currentColor();
    if (!target) return null;
    const idx = def.bulbs.findIndex((b, i) => b.color === target && !state.off.has(i));
    if (idx < 0) return null;
    state.hintsUsed++;
    return { bulbIndex: idx, color: target };
  }

  function reset() {
    state.round = 0;
    state.off.clear();
    state.moves = 0;
    state.won = false;
  }

  return { state, currentColor, tapBulb, getHint, reset, undo: () => false, stars: () => 3 };
}

// ------------------------------------------------ Strategic Lights-Out Tree Circuit

export function buildToggleMasks(n, edges) {
  const masks = Array.from({ length: n }, (_, i) => 1 << i);
  for (const [u, v] of edges) {
    masks[u] |= 1 << v;
    masks[v] |= 1 << u;
  }
  return masks;
}

export function initialLitMask(def) {
  const masks = buildToggleMasks(def.bulbs.length, def.edges);
  let lit = 0;
  for (const idx of def.seedClicks) lit ^= masks[idx];
  return lit;
}

/** Exact BFS solver over 2^n states (n <= 12 -> <= 4096 states, < 1 ms). */
export function solveLights(def, startLit = initialLitMask(def)) {
  const n = def.bulbs.length;
  const masks = buildToggleMasks(n, def.edges);
  if (startLit === 0) return { solvable: true, par: 0, clicks: [] };

  const prev = new Int32Array(1 << n).fill(-1);
  const move = new Int8Array(1 << n).fill(-1);
  const queue = [startLit];
  prev[startLit] = startLit;
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    for (let i = 0; i < n; i++) {
      const next = cur ^ masks[i];
      if (prev[next] !== -1) continue;
      prev[next] = cur;
      move[next] = i;
      if (next === 0) {
        const clicks = [];
        let s = 0;
        while (s !== startLit) {
          clicks.push(move[s]);
          s = prev[s];
        }
        clicks.reverse();
        return { solvable: true, par: clicks.length, clicks };
      }
      queue.push(next);
    }
  }
  return { solvable: false, par: Infinity, clicks: [] };
}

function createLightsOutPuzzle(def) {
  const n = def.bulbs.length;
  const masks = buildToggleMasks(n, def.edges);
  const startMask = initialLitMask(def);
  const history = [];

  const state = {
    family: 'lights',
    kind: 'lightsOut',
    def,
    masks,
    litMask: startMask,
    moves: 0,
    hintsUsed: 0,
    won: startMask === 0,
  };

  function isLit(i) {
    return (state.litMask & (1 << i)) !== 0;
  }

  function neighborsOf(i) {
    const out = [];
    for (let j = 0; j < n; j++) {
      if (j !== i && (masks[i] & (1 << j))) out.push(j);
    }
    return out;
  }

  function tapBulb(i) {
    if (state.won || i < 0 || i >= n) return { ok: false };
    history.push(state.litMask);
    state.litMask ^= masks[i];
    state.moves++;
    state.won = state.litMask === 0;
    const toggled = [];
    for (let j = 0; j < n; j++) if (masks[i] & (1 << j)) toggled.push(j);
    return { ok: true, index: i, toggled, litMask: state.litMask, won: state.won };
  }

  function undo() {
    if (!history.length) return false;
    state.litMask = history.pop();
    state.moves = Math.max(0, state.moves - 1);
    state.won = state.litMask === 0;
    return true;
  }

  function reset() {
    history.length = 0;
    state.litMask = startMask;
    state.moves = 0;
    state.won = startMask === 0;
  }

  function getHint() {
    if (state.won) return null;
    const sol = solveLights(def, state.litMask);
    if (!sol.solvable || !sol.clicks.length) return null;
    state.hintsUsed++;
    return { bulbIndex: sol.clicks[0], remaining: sol.par };
  }

  function stars() {
    const par = def.par || 3;
    const margin3 = def.strictPar ? 0 : 1;
    const margin2 = def.strictPar ? 2 : 3;
    if (state.moves <= par + margin3) return 3;
    if (state.moves <= par + margin2) return 2;
    return 1;
  }

  return { state, isLit, neighborsOf, tapBulb, undo, reset, getHint, stars };
}
