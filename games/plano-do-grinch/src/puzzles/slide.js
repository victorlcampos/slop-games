// Family 2 Puzzle Engine: Sneaky Kitchen & Grand Banquet Floor.
// Supports preschool cookie-counting (Cap 2 Kids), preschool size-seriation + Star (Cap 6 Kids),
// and strategic Waxed-Floor Ice-Slider puzzles with creaky one-way planks, brake rugs,
// and cooperative Grinch + Max bumper mechanics (Caps 2 & 6 Tweens/Adults).

export const DIRS = {
  up:    [0, -1],
  down:  [0, 1],
  left:  [-1, 0],
  right: [1, 0],
};

export function createSlidePuzzle(def) {
  if (def.kind === 'tapCount') return createTapCountPuzzle(def);
  if (def.kind === 'sizeOrder') return createSizeOrderPuzzle(def);
  return createIceSlidePuzzle(def);
}

// ------------------------------------------------ Cap 2 Kids: Cookie Count 1-2-3

function createTapCountPuzzle(def) {
  const state = {
    family: 'slide',
    kind: 'tapCount',
    def,
    collected: new Set(),
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function tapItem(id) {
    if (state.won) return { ok: false };
    const item = def.items.find((it) => it.id === id);
    if (!item || state.collected.has(id)) return { ok: false };
    state.moves++;
    if (item.isCookie) {
      state.collected.add(id);
      const count = state.collected.size;
      const totalCookies = def.items.filter((it) => it.isCookie).length;
      if (count >= totalCookies) state.won = true;
      return { ok: true, isCookie: true, count, won: state.won, item };
    }
    return { ok: false, isCookie: false, distraction: item.kind, item };
  }

  function getHint() {
    const next = def.items.find((it) => it.isCookie && !state.collected.has(it.id));
    if (!next) return null;
    state.hintsUsed++;
    return { itemId: next.id };
  }

  function reset() {
    state.collected.clear();
    state.moves = 0;
    state.won = false;
  }

  return { state, tapItem, getHint, reset, undo: () => false, stars: () => 3 };
}

// ------------------------------------------------ Cap 6 Kids: Size Seriation + Star

function createSizeOrderPuzzle(def) {
  const state = {
    family: 'slide',
    kind: 'sizeOrder',
    def,
    step: 0, // 0 -> small, 1 -> medium, 2 -> big, 3 -> golden star!
    collected: new Set(),
    starUnlocked: false,
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function tapItem(id) {
    if (state.won) return { ok: false };
    state.moves++;
    if (id === 'star') {
      if (state.starUnlocked) {
        state.collected.add('star');
        state.won = true;
        return { ok: true, isStar: true, won: true };
      }
      return { ok: false, reason: 'locked', expectedId: def.sequence[state.step].id };
    }
    const expected = def.sequence[state.step];
    if (!expected) return { ok: false };
    if (id === expected.id) {
      state.collected.add(id);
      state.step++;
      if (state.step >= def.sequence.length) state.starUnlocked = true;
      return { ok: true, step: state.step, starUnlocked: state.starUnlocked, itemId: id, won: false };
    }
    return { ok: false, reason: 'wrongSize', expectedId: expected.id };
  }

  function getHint() {
    if (state.won) return null;
    state.hintsUsed++;
    if (state.starUnlocked) return { itemId: 'star' };
    return { itemId: def.sequence[state.step].id };
  }

  function reset() {
    state.step = 0;
    state.collected.clear();
    state.starUnlocked = false;
    state.moves = 0;
    state.won = false;
  }

  return { state, tapItem, getHint, reset, undo: () => false, stars: () => 3 };
}

// ------------------------------------------------ Strategic Waxed-Floor Ice Slider

function parseSlideDef(def) {
  const walls = new Set((def.walls || []).map(([c, r]) => `${c},${r}`));
  const rugs = new Set((def.rugs || []).map(([c, r]) => `${c},${r}`));
  const creakyList = def.creaky || [];
  const creakyIndex = new Map(creakyList.map(([c, r], i) => [`${c},${r}`, i]));
  const targetList = def.targets || [];
  const targetIndex = new Map(targetList.map(([c, r], i) => [`${c},${r}`, i]));
  const fullTargetMask = (1 << targetList.length) - 1;
  return { walls, rugs, creakyList, creakyIndex, targetList, targetIndex, fullTargetMask };
}

/**
 * Simulates one slide of `actor` ('grinch' or 'max') in direction `dir`.
 * Pure function shared identically by runtime gameplay AND the exact BFS solver.
 */
export function simulateSlide(def, parsed, snap, actor, dir) {
  const delta = DIRS[dir];
  if (!delta) return null;
  const [dc, dr] = delta;
  const isMax = actor === 'max';
  if (isMax && !snap.max) return null;

  let [c, r] = isMax ? snap.max : snap.grinch;
  const other = isMax ? snap.grinch : snap.max;
  let targetMask = snap.targetMask;
  let creakyMask = snap.creakyMask;
  const path = [[c, r]];
  const newlyCollected = [];
  const newlyPopped = [];

  const isBlocked = (nc, nr) => {
    if (nc < 0 || nc >= def.cols || nr < 0 || nr >= def.rows) return true;
    const key = `${nc},${nr}`;
    if (parsed.walls.has(key)) return true;
    if (other && other[0] === nc && other[1] === nr) return true;
    const ci = parsed.creakyIndex.get(key);
    if (ci !== undefined && (creakyMask & (1 << ci))) return true;
    return false;
  };

  let moved = false;
  while (true) {
    const nc = c + dc;
    const nr = r + dr;
    if (isBlocked(nc, nr)) break;

    // Leaving a creaky plank pops it up behind the slider into a permanent wall!
    const prevCi = parsed.creakyIndex.get(`${c},${r}`);
    if (prevCi !== undefined && !(creakyMask & (1 << prevCi))) {
      creakyMask |= (1 << prevCi);
      newlyPopped.push(prevCi);
    }

    c = nc;
    r = nr;
    moved = true;
    path.push([c, r]);

    // Grinch collects cookies/dishes as he glides through them.
    if (!isMax) {
      const ti = parsed.targetIndex.get(`${c},${r}`);
      if (ti !== undefined && !(targetMask & (1 << ti))) {
        targetMask |= (1 << ti);
        newlyCollected.push(ti);
      }
      // Reaching the unlocked exit stops the Grinch triumphantly right on the goal!
      if (c === def.exit[0] && r === def.exit[1] && targetMask === parsed.fullTargetMask) {
        break;
      }
    }

    // Plush brake rugs stop whoever glides onto them immediately!
    if (parsed.rugs.has(`${c},${r}`)) break;
  }

  if (!moved) return null;

  const next = {
    grinch: isMax ? [...snap.grinch] : [c, r],
    max: isMax ? [c, r] : (snap.max ? [...snap.max] : null),
    targetMask,
    creakyMask,
  };
  const won =
    next.grinch[0] === def.exit[0] &&
    next.grinch[1] === def.exit[1] &&
    next.targetMask === parsed.fullTargetMask;

  return { next, path, newlyCollected, newlyPopped, won };
}

/** Exact Breadth-First Search solver — proves solvability, exact par, and optimal next move. */
export function solveSlide(def, startSnap = null) {
  const parsed = parseSlideDef(def);
  const init = startSnap || {
    grinch: [...def.grinch],
    max: def.max ? [...def.max] : null,
    targetMask: 0,
    creakyMask: 0,
  };

  const keyOf = (s) =>
    `${s.grinch[0]},${s.grinch[1]}|${s.max ? `${s.max[0]},${s.max[1]}` : '-'}|${s.targetMask}|${s.creakyMask}`;

  const isWin = (s) =>
    s.grinch[0] === def.exit[0] &&
    s.grinch[1] === def.exit[1] &&
    s.targetMask === parsed.fullTargetMask;

  if (isWin(init)) return { solvable: true, par: 0, moves: [] };

  const actors = init.max ? ['grinch', 'max'] : ['grinch'];
  const dirNames = ['up', 'down', 'left', 'right'];
  const visited = new Map([[keyOf(init), null]]);
  const queue = [init];
  let head = 0;

  while (head < queue.length && visited.size < 80000) {
    const cur = queue[head++];
    const curKey = keyOf(cur);
    for (const actor of actors) {
      for (const dir of dirNames) {
        const res = simulateSlide(def, parsed, cur, actor, dir);
        if (!res) continue;
        const nk = keyOf(res.next);
        if (visited.has(nk)) continue;
        visited.set(nk, { prev: curKey, actor, dir });
        if (res.won) {
          const moves = [];
          let k = nk;
          while (true) {
            const step = visited.get(k);
            if (!step) break;
            moves.push({ actor: step.actor, dir: step.dir });
            k = step.prev;
          }
          moves.reverse();
          return { solvable: true, par: moves.length, moves };
        }
        queue.push(res.next);
      }
    }
  }
  return { solvable: false, par: Infinity, moves: [] };
}

function createIceSlidePuzzle(def) {
  const parsed = parseSlideDef(def);
  const history = [];

  const freshSnap = () => ({
    grinch: [...def.grinch],
    max: def.max ? [...def.max] : null,
    targetMask: 0,
    creakyMask: 0,
  });

  const state = {
    family: 'slide',
    kind: 'iceSlide',
    def,
    parsed,
    snap: freshSnap(),
    activeActor: 'grinch',
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function selectActor(actor) {
    if (actor === 'max' && !state.snap.max) return false;
    if (actor !== 'grinch' && actor !== 'max') return false;
    state.activeActor = actor;
    return true;
  }

  function slide(dir, actorOverride = null) {
    if (state.won) return { ok: false };
    const actor = actorOverride || state.activeActor;
    const res = simulateSlide(def, parsed, state.snap, actor, dir);
    if (!res) return { ok: false, reason: 'blocked', actor, dir };

    history.push({ snap: structuredClone(state.snap), activeActor: state.activeActor });
    state.snap = res.next;
    state.activeActor = actor;
    state.moves++;
    state.won = res.won;
    return {
      ok: true,
      actor,
      dir,
      path: res.path,
      newlyCollected: res.newlyCollected,
      newlyPopped: res.newlyPopped,
      won: res.won,
    };
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return false;
    state.snap = prev.snap;
    state.activeActor = prev.activeActor;
    state.moves = Math.max(0, state.moves - 1);
    state.won = false;
    return true;
  }

  function reset() {
    history.length = 0;
    state.snap = freshSnap();
    state.activeActor = 'grinch';
    state.moves = 0;
    state.won = false;
  }

  function getHint() {
    if (state.won) return null;
    let sol = solveSlide(def, state.snap);
    let needsReset = false;
    if (!sol.solvable) {
      sol = solveSlide(def, freshSnap());
      needsReset = true;
    }
    if (!sol.solvable || !sol.moves.length) return null;
    state.hintsUsed++;
    return { ...sol.moves[0], remaining: sol.par, needsReset };
  }

  function stars() {
    const par = def.par || 6;
    const margin3 = def.strictPar ? 0 : 1;
    const margin2 = def.strictPar ? 2 : 3;
    if (state.moves <= par + margin3) return 3;
    if (state.moves <= par + margin2) return 2;
    return 1;
  }

  return {
    state,
    selectActor,
    slide,
    undo,
    reset,
    getHint,
    stars,
  };
}
