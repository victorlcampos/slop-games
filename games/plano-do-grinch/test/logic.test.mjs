// Exhaustive Node test suite for The Grinch's Grand Plan.
// Verifies all 18 puzzles mathematically via exact solvers, confirms unique logic
// solutions, checks 100% bilingual rhyme completeness, save recovery, and mobile display bounds.

import { scenario, check, checkEqual, installHeadlessDom, run } from 'slopkit/testing';
import { missingKeys } from 'slopkit/i18n';

import { CHAPTERS, createPuzzle } from '../src/puzzles/catalog.js';
import { solvePack, evaluatePolyConstraints } from '../src/puzzles/pack.js';
import { solveSlide } from '../src/puzzles/slide.js';
import { solveLights } from '../src/puzzles/lights.js';
import { solveStockings } from '../src/puzzles/stockings.js';
import { dict } from '../src/i18n.js';
import { freshSave, normalizeSave, totalStars, highestUnlockedChapter, CHAPTER_COUNT } from '../src/save.js';
import { deviceTier, fovForAspect, createPerfGuard, TIERS } from '../src/display.js';

scenario('catalog defines all 18 puzzles across 6 chapters and 3 age tiers', () => {
  check(CHAPTERS.length === CHAPTER_COUNT, `expected ${CHAPTER_COUNT} chapters, found ${CHAPTERS.length}`);
  for (const ch of CHAPTERS) {
    for (const mode of ['kids', 'tweens', 'adults']) {
      const p = createPuzzle(ch.index, mode);
      check(p && p.state, `chapter ${ch.id} (${mode}) failed to instantiate`);
      check(!p.state.won, `chapter ${ch.id} (${mode}) started already solved`);
    }
  }
});

scenario('all four strategic polyomino packing puzzles are mathematically solvable with their rules', () => {
  for (const [chIdx, mode] of [[0, 'tweens'], [0, 'adults'], [4, 'tweens'], [4, 'adults']]) {
    const def = CHAPTERS[chIdx].levels[mode];
    const sol = solvePack(def);
    check(sol !== null, `chapter ${chIdx + 1} (${mode}, rule=${def.rule}) has no valid packing solution`);
    const evalRes = evaluatePolyConstraints(def, sol);
    check(evalRes.won, `solver output for ch${chIdx + 1} (${mode}) failed constraint evaluation`);
    if (def.rule === 'balance') {
      check(evalRes.leftWeight === evalRes.rightWeight && evalRes.leftWeight > 0,
        `balance rule left=${evalRes.leftWeight} right=${evalRes.rightWeight}`);
    }
    if (def.rule === 'noAdjacentBells') {
      check(evalRes.bellConflicts.length === 0, `bell conflict remained: ${evalRes.bellConflicts.join(',')}`);
    }

    // Play out the solver solution through the live puzzle API + verify undo works
    const puzzle = createPuzzle(chIdx, mode);
    for (const piece of def.pieces) {
      const pl = sol[piece.id];
      const res = puzzle.placeAt(pl.col, pl.row, piece.id, pl.rot);
      check(res.ok, `failed placing ${piece.id} at (${pl.col},${pl.row}) rot=${pl.rot}`);
    }
    check(puzzle.state.won, `live play did not win ch${chIdx + 1} (${mode})`);
    check(puzzle.undo(), 'undo should revert last placement');
    check(!puzzle.state.won, 'undo did not clear won flag');
  }
});

scenario('all four waxed-floor ice-slider puzzles solve at exact par and honor special mechanics', () => {
  for (const [chIdx, mode] of [[1, 'tweens'], [1, 'adults'], [5, 'tweens'], [5, 'adults']]) {
    const def = CHAPTERS[chIdx].levels[mode];
    const sol = solveSlide(def);
    check(sol.solvable, `chapter ${chIdx + 1} (${mode}) ice-slider is unsolvable`);
    check(sol.par === def.par, `chapter ${chIdx + 1} (${mode}) par=${def.par} drifts from BFS optimal ${sol.par}`);

    // Verify Cap 2 Adults genuinely leverages creaky planks
    if (chIdx === 1 && mode === 'adults') {
      const noCreaky = solveSlide({ ...def, creaky: [] });
      check(!noCreaky.solvable || noCreaky.par > sol.par,
        `Cap 2 Adults creaky planks did not create a meaningful shortcut/constraint (noCreaky par=${noCreaky.par})`);
    }

    // Verify Cap 6 Coop puzzles STRICTLY require moving Max as a bumper!
    if (chIdx === 5) {
      const solo = solveSlide({ ...def, max: null });
      check(!solo.solvable, `Cap 6 (${mode}) should be impossible without Max acting as a bumper`);
      check(sol.moves.some((m) => m.actor === 'max'), `Cap 6 (${mode}) optimal solution never moved Max`);
    }

    // Follow Max's Hint step-by-step all the way to victory!
    const puzzle = createPuzzle(chIdx, mode);
    let safety = 30;
    while (!puzzle.state.won && safety-- > 0) {
      const hint = puzzle.getHint();
      check(hint && hint.dir, `hint missing at step ${puzzle.state.moves}`);
      const res = puzzle.slide(hint.dir, hint.actor);
      check(res.ok, `hint move ${hint.actor}:${hint.dir} was blocked`);
    }
    check(puzzle.state.won, `following Max's hints did not win ch${chIdx + 1} (${mode})`);
    check(puzzle.state.moves === sol.par, `hints took ${puzzle.state.moves} moves instead of optimal ${sol.par}`);
    check(puzzle.stars() === 3, `optimal par play earned ${puzzle.stars()} stars instead of 3`);
  }
});

scenario('tree Lights-Out circuits solve in exact minimal clicks and hint chain clears every bulb', () => {
  for (const mode of ['tweens', 'adults']) {
    const def = CHAPTERS[2].levels[mode];
    const sol = solveLights(def);
    check(sol.solvable, `Cap 3 (${mode}) Lights-Out is unsolvable`);
    check(sol.par === def.par, `Cap 3 (${mode}) par=${def.par} drifts from BFS optimal ${sol.par}`);

    const puzzle = createPuzzle(2, mode);
    let safety = 15;
    while (!puzzle.state.won && safety-- > 0) {
      const hint = puzzle.getHint();
      check(hint !== null, `hint missing for Cap 3 (${mode})`);
      const res = puzzle.tapBulb(hint.bulbIndex);
      check(res.ok, `hint bulb ${hint.bulbIndex} tap failed`);
    }
    check(puzzle.state.won && puzzle.state.litMask === 0, `Cap 3 (${mode}) ended with litMask=${puzzle.state.litMask}`);
    check(puzzle.state.moves === sol.par, `Cap 3 (${mode}) took ${puzzle.state.moves} instead of ${sol.par}`);
  }
});

scenario('fireplace stocking deduction and Zebra logic puzzles each have exactly ONE unique solution', () => {
  for (const mode of ['tweens', 'adults']) {
    const def = CHAPTERS[3].levels[mode];
    const sols = solveStockings(def);
    check(sols.length === 1, `Cap 4 (${mode}) has ${sols.length} solutions instead of 1 unique solution`);

    // Solve via live hook swaps guided by getHint()
    const puzzle = createPuzzle(3, mode);
    check(!puzzle.state.won, `Cap 4 (${mode}) started already solved`);
    let safety = 10;
    while (!puzzle.state.won && safety-- > 0) {
      const hint = puzzle.getHint();
      check(hint && hint.hooks.length === 2, `Cap 4 (${mode}) hint missing`);
      puzzle.tapHook(hint.hooks[0]);
      puzzle.tapHook(hint.hooks[1]);
    }
    check(puzzle.state.won, `Cap 4 (${mode}) hint swaps did not reach the unique solution`);
    checkEqual(puzzle.state.order, sols[0], `Cap 4 (${mode}) final order did not match unique solution`);
  }
});

scenario('all six preschool (3-4yo) puzzles are non-punitive, hint-guided, and award 3 joyful stars', () => {
  // Cap 1 Kids: match 3 sled items
  const p1 = createPuzzle(0, 'kids');
  check(!p1.tryPlace('hat', 'lantern').ok, 'wrong slot should politely decline without ending the game');
  check(!p1.state.won, 'wrong tap must not end game');
  for (const it of CHAPTERS[0].levels.kids.items) {
    p1.selectPiece(it.id);
    check(p1.tryPlace(it.id, it.id).ok, `failed matching ${it.id}`);
  }
  check(p1.state.won && p1.stars() === 3, 'Cap 1 Kids did not win with 3 stars');

  // Cap 2 Kids: count 3 cookies, ignore silly slipper & sock
  const p2 = createPuzzle(1, 'kids');
  const yuck = p2.tapItem('slipper');
  check(!yuck.ok && yuck.distraction === 'slipper', 'slipper should trigger funny distraction');
  for (const id of ['cookie1', 'cookie2', 'cookie3']) check(p2.tapItem(id).ok, `cookie ${id} failed`);
  check(p2.state.won && p2.stars() === 3, 'Cap 2 Kids did not win with 3 stars');

  // Cap 3 Kids: 3 color sorting rounds
  const p3 = createPuzzle(2, 'kids');
  let guard = 20;
  while (!p3.state.won && guard-- > 0) {
    const h = p3.getHint();
    check(p3.tapBulb(h.bulbIndex).ok, `Cap 3 Kids hint bulb ${h.bulbIndex} failed`);
  }
  check(p3.state.won && p3.stars() === 3, 'Cap 3 Kids did not finish all 3 color rounds');

  // Cap 4 Kids: pairs + ABAB visual pattern
  const p4 = createPuzzle(3, 'kids');
  let g4 = 15;
  while (!p4.state.won && g4-- > 0) {
    const h = p4.getHint();
    if (h.stage === 'pairs') {
      p4.tapSlot(h.indices[0]);
      p4.tapSlot(h.indices[1]);
    } else {
      p4.tapSlot(h.choiceIndex);
    }
  }
  check(p4.state.won && p4.stars() === 3, 'Cap 4 Kids did not finish pairs + ABAB pattern');

  // Cap 5 Kids: 4 geometric shapes
  const p5 = createPuzzle(4, 'kids');
  for (const it of CHAPTERS[4].levels.kids.items) check(p5.tryPlace(it.id, it.id).ok, `Cap 5 shape ${it.id} failed`);
  check(p5.state.won && p5.stars() === 3, 'Cap 5 Kids did not win with 3 stars');

  // Cap 6 Kids: size seriation Small -> Medium -> Big -> Golden Star
  const p6 = createPuzzle(5, 'kids');
  check(!p6.tapItem('roast').ok, 'tapping giant roast before small cupcake should gently prompt smallest first');
  check(!p6.tapItem('star').ok, 'star should stay locked until dishes are picked in size order');
  for (const id of ['cupcake', 'pudding', 'roast', 'star']) check(p6.tapItem(id).ok, `Cap 6 Kids tap ${id} failed`);
  check(p6.state.won && p6.stars() === 3, 'Cap 6 Kids did not complete size seriation + Star');
});

scenario('every bilingual UI string and every rhyming stanza exists in both English and Portuguese', () => {
  const holes = missingKeys(dict);
  check(holes.length === 0, `missing translations: ${holes.join(', ')}`);

  const requiredStoryKeys = [
    'story.prologue.1', 'story.prologue.2', 'story.prologue.3',
    'story.epilogue.1', 'story.epilogue.2', 'story.epilogue.3',
    'react.nudge.1', 'react.nudge.2', 'react.nudge.3', 'react.nudge.4',
    'react.cheer.1', 'react.cheer.2', 'react.cheer.3', 'react.cheer.4',
  ];
  for (let i = 1; i <= 6; i++) {
    requiredStoryKeys.push(`ch.${i}.title`, `ch.${i}.intro`, `ch.${i}.kidsHint`, `ch.${i}.win`);
  }
  for (const k of requiredStoryKeys) {
    check(dict[k] && dict[k].en.trim().length > 8 && dict[k].pt.trim().length > 8,
      `story key "${k}" is missing or too short`);
  }
});

scenario('save normalization survives damaged saves and computes progress cleanly', () => {
  const fresh = freshSave();
  check(totalStars(fresh, 'kids') === 0, 'fresh save should have 0 stars');
  check(highestUnlockedChapter(fresh, 'kids') === 0, 'fresh save should start at room 0');

  const recovered = normalizeSave({ mode: 'invalid', stars: { adults: [9, -2, 'bad', 3] } }, fresh);
  check(recovered.mode === 'kids', `invalid mode fell back to ${recovered.mode}`);
  checkEqual(recovered.stars.adults, [3, 0, 0, 3, 0, 0], 'damaged stars array was not clamped cleanly');
  check(totalStars(recovered, 'adults') === 6, `totalStars computed ${totalStars(recovered, 'adults')}`);
});

scenario('mobile display tiering, responsive FOV, and 60 FPS performance guard behave within bounds', () => {
  check(deviceTier({ coarse: true, minSide: 390, cores: 6 }) === 0, 'portrait phone should map to tier 0');
  check(deviceTier({ coarse: true, minSide: 820, cores: 6 }) === 1, 'tablet should map to tier 1');
  check(deviceTier({ coarse: false, minSide: 1080, cores: 8 }) === 2, 'desktop should map to tier 2');
  check(TIERS[0].maxPixelRatio <= 1.5, `phone DPR ceiling ${TIERS[0].maxPixelRatio} is too heavy for 60 FPS`);

  const portraitFov = fovForAspect(390 / 844);
  const desktopFov = fovForAspect(16 / 9);
  check(portraitFov > desktopFov && portraitFov <= 64,
    `portrait FOV (${portraitFov}) should widen gently over desktop (${desktopFov}) without fisheye`);

  const guard = createPerfGuard(1.5, 1.0);
  let dropped = false;
  for (let i = 0; i < 60; i++) {
    const r = guard.sample(1 / 38); // simulate 38 FPS overload
    if (r.changed) dropped = true;
  }
  check(dropped && guard.dpr < 1.5, `perf guard failed to trim DPR under load (dpr=${guard.dpr})`);
});

scenario('pre-rendered CGI asset pack and bilingual neural voices are complete and 2.5D cinema engine draws all 18 boards headlessly', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const { ASSET_KEYS } = await import('../src/render/assets.js');
  const assetsDir = path.resolve(import.meta.dirname, '../assets');
  for (const key of ASSET_KEYS) {
    check(existsSync(path.join(assetsDir, `${key}.webp`)), `missing CGI asset ${key}.webp`);
  }
  for (const vFile of ['voice_pt.m4a', 'voice_en.m4a', 'voice_manifest.json']) {
    check(existsSync(path.join(assetsDir, vFile)), `missing neural voice asset ${vFile}`);
  }
  const manifest = JSON.parse(readFileSync(path.join(assetsDir, 'voice_manifest.json'), 'utf8'));
  for (const lang of ['pt', 'en']) {
    check(manifest[lang] && Object.keys(manifest[lang]).length >= 45, `${lang} voice manifest has too few cues`);
    for (const k of ['story.prologue.1', 'ch.1.intro', 'ch.6.win', 'story.epilogue.3', 'sfx.grinch.laugh1', 'sfx.grinch.grumble']) {
      check(Array.isArray(manifest[lang][k]) && manifest[lang][k][1] > 0.3, `missing or empty ${lang} voice cue "${k}"`);
    }
  }

  installHeadlessDom();
  const { createCinemaEngine } = await import('../src/render/cinema.js');
  const canvas = document.createElement('canvas');
  const engine = createCinemaEngine(canvas);

  engine.grinch.setMood('heartGrown');
  engine.grinch.setSpeaking(true);
  engine.grinch.setHeartSize(3);
  engine.max.bounce(1);
  engine.room.burst(0, 1, 0);
  engine.setSceneMode('menu');
  engine.renderFrame(1 / 60);

  for (const ch of CHAPTERS) {
    for (const mode of ['kids', 'tweens', 'adults']) {
      const p = createPuzzle(ch.index, mode);
      engine.setSceneMode(ch.roomTheme);
      engine.board.mount(p, mode);
      engine.renderFrame(1 / 60);
      check(engine.board.interactables.length > 0, `2.5D board for ch${ch.id} (${mode}) registered 0 clickable hitboxes`);
    }
  }
});

await run("The Grinch's Grand Plan");
