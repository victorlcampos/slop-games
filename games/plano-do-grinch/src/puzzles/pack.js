// Family 1 Puzzle Engine: 3D Sled & Sleigh-Sack Packing.
// Handles both preschool silhouette/shape matching (3-4yo) and polyomino packing
// with optional rotation, weight-balance, fragile-border, and non-adjacent-bell constraints.

export function normalizeCells(cells) {
  let minC = Infinity;
  let minR = Infinity;
  for (const [c, r] of cells) {
    if (c < minC) minC = c;
    if (r < minR) minR = r;
  }
  return cells.map(([c, r]) => [c - minC, r - minR]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

export function rotateCells(cells, rot = 0) {
  const steps = ((rot % 4) + 4) % 4;
  let cur = cells.map(([c, r]) => [c, r]);
  for (let i = 0; i < steps; i++) {
    cur = cur.map(([c, r]) => [-r, c]);
  }
  let minC = Infinity;
  let minR = Infinity;
  for (const [c, r] of cur) {
    if (c < minC) minC = c;
    if (r < minR) minR = r;
  }
  return cur.map(([c, r]) => [c - minC, r - minR]);
}

export function pieceBounds(cells) {
  let maxC = 0;
  let maxR = 0;
  for (const [c, r] of cells) {
    if (c > maxC) maxC = c;
    if (r > maxR) maxR = r;
  }
  return { w: maxC + 1, h: maxR + 1 };
}

/** Rotate a specific cell index (e.g. weighted badge cell) consistently with rotateCells. */
export function rotatedWeightCell(piece, rot = 0) {
  if (piece.weightCellIndex === undefined) return null;
  const rotated = rotateCells(piece.cells, rot);
  return rotated[piece.weightCellIndex] || rotated[0];
}

export function createPackPuzzle(def) {
  if (def.kind === 'match') return createMatchPuzzle(def);
  return createPolyPuzzle(def);
}

// ------------------------------------------------ Preschool Silhouette/Shape Match

function createMatchPuzzle(def) {
  const state = {
    family: 'pack',
    kind: 'match',
    def,
    placed: new Set(),
    selected: null,
    moves: 0,
    hintsUsed: 0,
    won: false,
  };

  function selectPiece(id) {
    if (state.won || state.placed.has(id)) return { ok: false };
    state.selected = state.selected === id ? null : id;
    return { ok: true, selected: state.selected };
  }

  function tryPlace(pieceId, slotId) {
    if (state.won) return { ok: false };
    const pid = pieceId || state.selected;
    if (!pid || state.placed.has(pid)) return { ok: false, reason: 'none' };
    state.moves++;
    if (pid === slotId) {
      state.placed.add(pid);
      state.selected = null;
      if (state.placed.size === def.items.length) state.won = true;
      return { ok: true, matched: true, pieceId: pid, slotId, won: state.won };
    }
    return { ok: false, matched: false, pieceId: pid, slotId };
  }

  function getHint() {
    const next = def.items.find((it) => !state.placed.has(it.id));
    if (!next) return null;
    state.hintsUsed++;
    return { pieceId: next.id, slotId: next.id };
  }

  function reset() {
    state.placed.clear();
    state.selected = null;
    state.moves = 0;
    state.won = false;
  }

  return {
    state,
    selectPiece,
    tryPlace,
    getHint,
    reset,
    undo: () => false,
    stars: () => 3,
  };
}

// ------------------------------------------------ Strategic Polyomino Packing

export function evaluatePolyConstraints(def, placements) {
  const { cols, rows, rule = 'none', pieces } = def;
  const byId = new Map(pieces.map((p) => [p.id, p]));
  const occupied = new Map();

  for (const [id, pl] of Object.entries(placements)) {
    const piece = byId.get(id);
    if (!piece) continue;
    const cells = rotateCells(piece.cells, pl.rot);
    for (const [dc, dr] of cells) {
      occupied.set(`${pl.col + dc},${pl.row + dr}`, id);
    }
  }

  const totalOpen = cols * rows - (def.blocked ? def.blocked.length : 0);
  const allPlaced = Object.keys(placements).length === pieces.length && occupied.size === totalOpen;

  let leftWeight = 0;
  let rightWeight = 0;
  const half = cols / 2;
  if (rule === 'balance') {
    for (const [id, pl] of Object.entries(placements)) {
      const piece = byId.get(id);
      if (!piece || !piece.weight) continue;
      const wc = rotatedWeightCell(piece, pl.rot);
      const col = pl.col + wc[0];
      if (col < half) leftWeight += piece.weight;
      else rightWeight += piece.weight;
    }
  }

  let fragileOk = true;
  if (rule === 'fragileEdge') {
    for (const [id, pl] of Object.entries(placements)) {
      const piece = byId.get(id);
      if (!piece || !piece.fragile) continue;
      const cells = rotateCells(piece.cells, pl.rot);
      for (const [dc, dr] of cells) {
        const c = pl.col + dc;
        const r = pl.row + dr;
        if (c > 0 && c < cols - 1 && r > 0 && r < rows - 1) fragileOk = false;
      }
    }
  }

  const bellConflicts = new Set();
  if (rule === 'noAdjacentBells') {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [key, id] of occupied.entries()) {
      const p = byId.get(id);
      if (!p || !p.bell) continue;
      const [c, r] = key.split(',').map(Number);
      for (const [dc, dr] of dirs) {
        const other = occupied.get(`${c + dc},${r + dr}`);
        if (other && other !== id && byId.get(other)?.bell) {
          bellConflicts.add(id);
          bellConflicts.add(other);
        }
      }
    }
  }

  let ruleOk = true;
  if (rule === 'balance') ruleOk = allPlaced && leftWeight === rightWeight;
  else if (rule === 'fragileEdge') ruleOk = fragileOk;
  else if (rule === 'noAdjacentBells') ruleOk = bellConflicts.size === 0;

  return {
    allPlaced,
    ruleOk,
    won: allPlaced && ruleOk,
    leftWeight,
    rightWeight,
    fragileOk,
    bellConflicts: [...bellConflicts],
  };
}

/** Exact backtracking solver for polyomino packing + special rules. */
export function solvePack(def, fixedPlacements = {}) {
  const { cols, rows, blocked = [], pieces, rule = 'none' } = def;
  const blockedSet = new Set(blocked.map(([c, r]) => `${c},${r}`));
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  for (const [c, r] of blocked) grid[r][c] = '#';

  const result = { ...fixedPlacements };
  const placedIds = new Set(Object.keys(fixedPlacements));

  for (const [id, pl] of Object.entries(fixedPlacements)) {
    const piece = pieces.find((p) => p.id === id);
    if (!piece) return null;
    const cells = rotateCells(piece.cells, pl.rot);
    for (const [dc, dr] of cells) {
      const c = pl.col + dc;
      const r = pl.row + dr;
      if (c < 0 || c >= cols || r < 0 || r >= rows || grid[r][c] !== null) return null;
      grid[r][c] = id;
    }
  }

  const remaining = pieces.filter((p) => !placedIds.has(p.id));
  // Precompute distinct orientations per remaining piece to prune search tightly.
  const variants = new Map();
  for (const p of remaining) {
    const seen = new Set();
    const list = [];
    for (let rot = 0; rot < 4; rot++) {
      const cells = rotateCells(p.cells, rot);
      const wc = rotatedWeightCell(p, rot);
      const sig = normalizeCells(cells).map((x) => x.join(',')).join(';') + (wc ? `|${wc.join(',')}` : '');
      if (seen.has(sig)) continue;
      seen.add(sig);
      list.push({ rot, cells, wc });
    }
    variants.set(p.id, list);
  }

  // Sort pieces by constraint tightness: fragile, bell, larger size first.
  remaining.sort((a, b) =>
    (b.fragile ? 10 : 0) - (a.fragile ? 10 : 0) ||
    (b.bell ? 5 : 0) - (a.bell ? 5 : 0) ||
    b.cells.length - a.cells.length
  );

  const byId = new Map(pieces.map((p) => [p.id, p]));
  let nodes = 0;
  const MAX_NODES = 120000;

  function canPlaceBell(c, r, id) {
    if (rule !== 'noAdjacentBells') return true;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dc, dr] of dirs) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
        const occ = grid[nr][nc];
        if (occ && occ !== '#' && occ !== id && byId.get(occ)?.bell) return false;
      }
    }
    return true;
  }

  function backtrack(idx) {
    if (++nodes > MAX_NODES) return false;
    if (idx === remaining.length) {
      return evaluatePolyConstraints(def, result).won;
    }

    const piece = remaining[idx];
    const orientList = variants.get(piece.id);

    for (const { rot, cells } of orientList) {
      const { w, h } = pieceBounds(cells);
      for (let r = 0; r <= rows - h; r++) {
        for (let c = 0; c <= cols - w; c++) {
          let ok = true;
          for (const [dc, dr] of cells) {
            const nc = c + dc;
            const nr = r + dr;
            if (grid[nr][nc] !== null || blockedSet.has(`${nc},${nr}`)) {
              ok = false;
              break;
            }
            if (rule === 'fragileEdge' && piece.fragile) {
              if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1) {
                ok = false;
                break;
              }
            }
            if (piece.bell && !canPlaceBell(nc, nr, piece.id)) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;

          for (const [dc, dr] of cells) grid[r + dr][c + dc] = piece.id;
          result[piece.id] = { col: c, row: r, rot };
          if (backtrack(idx + 1)) return true;
          delete result[piece.id];
          for (const [dc, dr] of cells) grid[r + dr][c + dc] = null;
        }
      }
    }
    return false;
  }

  return backtrack(0) ? result : null;
}

function createPolyPuzzle(def) {
  const blockedSet = new Set((def.blocked || []).map(([c, r]) => `${c},${r}`));
  const byId = new Map(def.pieces.map((p) => [p.id, p]));
  const history = [];

  const state = {
    family: 'pack',
    kind: 'poly',
    def,
    placements: {},
    rotations: Object.fromEntries(def.pieces.map((p) => [p.id, 0])),
    selected: def.pieces[0]?.id || null,
    moves: 0,
    hintsUsed: 0,
    won: false,
    constraints: evaluatePolyConstraints(def, {}),
  };

  function snapshot() {
    history.push({
      placements: structuredClone(state.placements),
      rotations: { ...state.rotations },
      selected: state.selected,
    });
  }

  function refresh() {
    state.constraints = evaluatePolyConstraints(def, state.placements);
    state.won = state.constraints.won;
  }

  function isCellFree(c, r, ignoreId = null) {
    if (c < 0 || c >= def.cols || r < 0 || r >= def.rows) return false;
    if (blockedSet.has(`${c},${r}`)) return false;
    for (const [id, pl] of Object.entries(state.placements)) {
      if (id === ignoreId) continue;
      const cells = rotateCells(byId.get(id).cells, pl.rot);
      for (const [dc, dr] of cells) {
        if (pl.col + dc === c && pl.row + dr === r) return false;
      }
    }
    return true;
  }

  function canPlaceAt(pieceId, col, row, rot = state.rotations[pieceId] || 0) {
    const piece = byId.get(pieceId);
    if (!piece) return false;
    const cells = rotateCells(piece.cells, rot);
    for (const [dc, dr] of cells) {
      if (!isCellFree(col + dc, row + dr, pieceId)) return false;
    }
    return true;
  }

  /** Finds a nearby valid anchor when tapping inside a piece's intended footprint. */
  function findSnapAnchor(pieceId, tapCol, tapRow, rot = state.rotations[pieceId] || 0) {
    const piece = byId.get(pieceId);
    if (!piece) return null;
    const cells = rotateCells(piece.cells, rot);
    if (canPlaceAt(pieceId, tapCol, tapRow, rot)) return { col: tapCol, row: tapRow };
    // Try aligning any cell of the piece with the tapped cell.
    for (const [dc, dr] of cells) {
      const ac = tapCol - dc;
      const ar = tapRow - dr;
      if (canPlaceAt(pieceId, ac, ar, rot)) return { col: ac, row: ar };
    }
    return null;
  }

  function selectPiece(id) {
    if (state.won || !byId.has(id)) return { ok: false };
    state.selected = id;
    return { ok: true, selected: id };
  }

  function rotateSelected() {
    if (state.won || !state.selected) return { ok: false };
    const id = state.selected;
    const nextRot = ((state.rotations[id] || 0) + 1) % 4;
    if (state.placements[id]) {
      const cur = state.placements[id];
      if (canPlaceAt(id, cur.col, cur.row, nextRot)) {
        snapshot();
        state.rotations[id] = nextRot;
        state.placements[id] = { col: cur.col, row: cur.row, rot: nextRot };
        state.moves++;
        refresh();
        return { ok: true, pieceId: id, rot: nextRot, won: state.won };
      }
      // If it doesn't fit rotated in place, lift it to the tray rotated so the player can drop it freely.
      snapshot();
      delete state.placements[id];
      state.rotations[id] = nextRot;
      refresh();
      return { ok: true, pieceId: id, rot: nextRot, lifted: true, won: false };
    }
    state.rotations[id] = nextRot;
    return { ok: true, pieceId: id, rot: nextRot, won: false };
  }

  function placeAt(col, row, pieceId = state.selected, rotOverride = null) {
    if (state.won) return { ok: false };
    const id = pieceId || state.selected;
    if (!id || !byId.has(id)) return { ok: false };
    const rot = rotOverride !== null ? ((rotOverride % 4) + 4) % 4 : (state.rotations[id] || 0);
    const anchor = rotOverride !== null
      ? (canPlaceAt(id, col, row, rot) ? { col, row } : null)
      : findSnapAnchor(id, col, row, rot);
    if (!anchor) return { ok: false, reason: 'blocked' };

    snapshot();
    state.rotations[id] = rot;
    state.placements[id] = { col: anchor.col, row: anchor.row, rot };
    state.moves++;
    refresh();
    // Auto-advance selection to the next unplaced piece for fast thumb flow.
    const nextUnplaced = def.pieces.find((p) => !state.placements[p.id]);
    if (nextUnplaced) state.selected = nextUnplaced.id;
    return { ok: true, pieceId: id, placement: state.placements[id], won: state.won, constraints: state.constraints };
  }

  function removePiece(pieceId) {
    if (state.won || !state.placements[pieceId]) return { ok: false };
    snapshot();
    delete state.placements[pieceId];
    state.selected = pieceId;
    refresh();
    return { ok: true, pieceId };
  }

  function pieceAtCell(col, row) {
    for (const [id, pl] of Object.entries(state.placements)) {
      const cells = rotateCells(byId.get(id).cells, pl.rot);
      for (const [dc, dr] of cells) {
        if (pl.col + dc === col && pl.row + dr === row) return id;
      }
    }
    return null;
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return false;
    state.placements = prev.placements;
    state.rotations = prev.rotations;
    state.selected = prev.selected;
    state.moves = Math.max(0, state.moves - 1);
    refresh();
    return true;
  }

  function reset() {
    history.length = 0;
    state.placements = {};
    state.rotations = Object.fromEntries(def.pieces.map((p) => [p.id, 0]));
    state.selected = def.pieces[0]?.id || null;
    state.moves = 0;
    refresh();
  }

  function getHint() {
    if (state.won) return null;
    // Try completing the player's current placements first; if in a dead end, solve fresh.
    let sol = solvePack(def, state.placements);
    let needsReplace = false;
    if (!sol) {
      sol = solvePack(def, {});
      needsReplace = true;
    }
    if (!sol) return null;
    state.hintsUsed++;
    // Pick an unplaced piece first, or a misplaced piece if all are down.
    const unplaced = def.pieces.find((p) => !state.placements[p.id]);
    const target = unplaced || def.pieces.find((p) => {
      const cur = state.placements[p.id];
      const goal = sol[p.id];
      return !cur || cur.col !== goal.col || cur.row !== goal.row || cur.rot !== goal.rot;
    });
    if (!target) return null;
    return { pieceId: target.id, ...sol[target.id], needsReplace };
  }

  function stars() {
    const par = def.par || def.pieces.length;
    if (state.moves <= par + 2) return 3;
    if (state.moves <= par + 6) return 2;
    return 1;
  }

  return {
    state,
    selectPiece,
    rotateSelected,
    placeAt,
    removePiece,
    pieceAtCell,
    canPlaceAt,
    undo,
    reset,
    getHint,
    stars,
  };
}
