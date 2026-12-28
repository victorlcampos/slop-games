// Family 3B Puzzle Engine: The Fireplace Stockings.
// Supports preschool pair-matching + ABAB visual pattern (Cap 4 Kids) and
// live-evaluated visual deduction / Zebra logic puzzles with guaranteed unique solutions (Cap 4 Tweens & Adults).

export const STOCKING_META = {
  R: { id: 'R', color: '#dc2626', accent: '#fde047', symbol: '⭐', pattern: 'stripes', name: { en: 'Red ⭐', pt: 'Vermelha ⭐' } },
  Y: { id: 'Y', color: '#eab308', accent: '#fff7ed', symbol: '☀️', pattern: 'dots',    name: { en: 'Gold ☀️', pt: 'Dourada ☀️' } },
  B: { id: 'B', color: '#2563eb', accent: '#e0f2fe', symbol: '❄️', pattern: 'zigzag',  name: { en: 'Blue ❄️', pt: 'Azul ❄️' } },
  G: { id: 'G', color: '#16a34a', accent: '#fef08a', symbol: '🌲', pattern: 'plaid',   name: { en: 'Green 🌲', pt: 'Verde 🌲' } },
  P: { id: 'P', color: '#7c3aed', accent: '#f3e8ff', symbol: '❤️', pattern: 'spiral',  name: { en: 'Purple ❤️', pt: 'Roxa ❤️' } },
};

export function createStockingsPuzzle(def) {
  if (def.kind === 'pairsAndPattern') return createKidsStockingsPuzzle(def);
  return createDeductionPuzzle(def);
}

// ------------------------------------------------ Cap 4 Kids: Pairs + ABAB Pattern

function createKidsStockingsPuzzle(def) {
  const state = {
    family: 'stockings',
    kind: 'pairsAndPattern',
    def,
    stage: 'pairs', // 'pairs' -> 'abab'
    selectedIdx: null,
    matched: new Set(),
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function tapSlot(idx) {
    if (state.won) return { ok: false };
    if (state.stage === 'pairs') {
      if (state.matched.has(idx) || idx < 0 || idx >= def.pairCards.length) return { ok: false };
      if (state.selectedIdx === null) {
        state.selectedIdx = idx;
        return { ok: true, stage: 'pairs', selectedIdx: idx };
      }
      if (state.selectedIdx === idx) {
        state.selectedIdx = null;
        return { ok: true, stage: 'pairs', selectedIdx: null };
      }
      state.moves++;
      const first = state.selectedIdx;
      state.selectedIdx = null;
      if (def.pairCards[first] === def.pairCards[idx]) {
        state.matched.add(first);
        state.matched.add(idx);
        let stageCleared = false;
        if (state.matched.size === def.pairCards.length) {
          state.stage = 'abab';
          stageCleared = true;
        }
        return { ok: true, stage: 'pairs', matched: [first, idx], stageCleared, won: false };
      }
      return { ok: false, stage: 'pairs', mismatch: [first, idx] };
    }

    // Stage 2: ABAB choice (idx is index into def.abab.choices)
    const choice = def.abab.choices[idx];
    if (!choice) return { ok: false };
    state.moves++;
    if (choice === def.abab.answer) {
      state.won = true;
      return { ok: true, stage: 'abab', choice, won: true };
    }
    return { ok: false, stage: 'abab', choice };
  }

  function getHint() {
    if (state.won) return null;
    state.hintsUsed++;
    if (state.stage === 'pairs') {
      const first = state.selectedIdx !== null
        ? state.selectedIdx
        : def.pairCards.findIndex((_, i) => !state.matched.has(i));
      const mate = def.pairCards.findIndex((c, i) => i !== first && c === def.pairCards[first] && !state.matched.has(i));
      return { stage: 'pairs', indices: [first, mate] };
    }
    const answerIdx = def.abab.choices.indexOf(def.abab.answer);
    return { stage: 'abab', choiceIndex: answerIdx };
  }

  function reset() {
    state.stage = 'pairs';
    state.selectedIdx = null;
    state.matched.clear();
    state.moves = 0;
    state.won = false;
  }

  return { state, tapSlot, getHint, reset, undo: () => false, stars: () => 3 };
}

// ------------------------------------------------ Strategic Visual Deduction / Zebra

export function evalClue(order, clue) {
  const ia = order.indexOf(clue.a);
  const ib = clue.b !== undefined ? order.indexOf(clue.b) : -1;
  switch (clue.type) {
    case 'at':        return ia === clue.pos - 1;
    case 'notAt':     return ia !== clue.pos - 1;
    case 'leftOf':    return ia >= 0 && ib >= 0 && ia < ib;
    case 'nextTo':    return ia >= 0 && ib >= 0 && Math.abs(ia - ib) === 1;
    case 'notNextTo': return ia >= 0 && ib >= 0 && Math.abs(ia - ib) > 1;
    case 'dist':      return ia >= 0 && ib >= 0 && Math.abs(ia - ib) === clue.d + 1;
    case 'edge':      return ia === 0 || ia === order.length - 1;
    default:          return false;
  }
}

export function permutations(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permutations(rest)) out.push([arr[i], ...p]);
  }
  return out;
}

/** Exact permutation solver — returns all arrangements satisfying every clue. */
export function solveStockings(def) {
  const all = permutations(def.items);
  return all.filter((order) => def.clues.every((c) => evalClue(order, c)));
}

function createDeductionPuzzle(def) {
  const solutions = solveStockings(def);
  const history = [];

  const state = {
    family: 'stockings',
    kind: 'deduction',
    def,
    order: def.initialOrder.slice(),
    selectedHook: null,
    clueStatus: def.clues.map((c) => evalClue(def.initialOrder, c)),
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function refresh() {
    state.clueStatus = def.clues.map((c) => evalClue(state.order, c));
    state.won = state.clueStatus.every(Boolean);
  }
  refresh();

  function tapHook(idx) {
    if (state.won || idx < 0 || idx >= state.order.length) return { ok: false };
    if (state.selectedHook === null) {
      state.selectedHook = idx;
      return { ok: true, selectedHook: idx, swapped: false };
    }
    if (state.selectedHook === idx) {
      state.selectedHook = null;
      return { ok: true, selectedHook: null, swapped: false };
    }
    const a = state.selectedHook;
    const b = idx;
    history.push(state.order.slice());
    [state.order[a], state.order[b]] = [state.order[b], state.order[a]];
    state.selectedHook = null;
    state.moves++;
    refresh();
    return { ok: true, swapped: true, hooks: [a, b], won: state.won, clueStatus: state.clueStatus };
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return false;
    state.order = prev;
    state.selectedHook = null;
    state.moves = Math.max(0, state.moves - 1);
    refresh();
    return true;
  }

  function reset() {
    history.length = 0;
    state.order = def.initialOrder.slice();
    state.selectedHook = null;
    state.moves = 0;
    refresh();
  }

  function getHint() {
    if (state.won || !solutions.length) return null;
    const target = solutions[0];
    state.hintsUsed++;
    // Find first mismatched position and suggest swapping it with where its true stocking sits.
    for (let i = 0; i < target.length; i++) {
      if (state.order[i] !== target[i]) {
        const j = state.order.indexOf(target[i]);
        return { hooks: [i, j] };
      }
    }
    return null;
  }

  function stars() {
    const par = def.par || 3;
    const margin3 = def.strictPar ? 0 : 1;
    const margin2 = def.strictPar ? 2 : 3;
    if (state.moves <= par + margin3) return 3;
    if (state.moves <= par + margin2) return 2;
    return 1;
  }

  return { state, tapHook, undo, reset, getHint, stars };
}
