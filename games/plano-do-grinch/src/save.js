// Progress persistence via slopkit/save.
// Stores unlocked progress, best stars per (mode, chapter), and active mode.

import { createSave } from 'slopkit/save';

export const MODES = ['kids', 'tweens', 'adults'];
export const CHAPTER_COUNT = 6;

export function freshSave() {
  const stars = {};
  const seenPrologue = {};
  for (const mode of MODES) {
    stars[mode] = Array(CHAPTER_COUNT).fill(0);
    seenPrologue[mode] = false;
  }
  return {
    mode: 'kids',
    stars,
    seenPrologue,
    epilogueDone: { kids: false, tweens: false, adults: false },
  };
}

export function normalizeSave(raw, base) {
  const out = base ? structuredClone(base) : freshSave();
  if (!raw || typeof raw !== 'object') return out;

  if (MODES.includes(raw.mode)) out.mode = raw.mode;

  for (const mode of MODES) {
    const arr = raw.stars && Array.isArray(raw.stars[mode]) ? raw.stars[mode] : [];
    out.stars[mode] = Array.from({ length: CHAPTER_COUNT }, (_, i) => {
      const n = Number(arr[i]);
      return Number.isFinite(n) ? Math.max(0, Math.min(3, Math.round(n))) : 0;
    });
    out.seenPrologue[mode] = Boolean(raw.seenPrologue && raw.seenPrologue[mode]);
    out.epilogueDone[mode] = Boolean(raw.epilogueDone && raw.epilogueDone[mode]);
  }
  return out;
}

export function createProgressStore(i18n) {
  return createSave({
    game: 'plano-do-grinch',
    version: 1,
    initial: freshSave,
    normalize: normalizeSave,
    i18n,
  });
}

export function highestUnlockedChapter(save, mode) {
  const list = (save && save.stars && save.stars[mode]) || [];
  let unlocked = 0;
  for (let i = 0; i < CHAPTER_COUNT; i++) {
    if (list[i] > 0) unlocked = Math.min(CHAPTER_COUNT - 1, i + 1);
  }
  return unlocked;
}

export function totalStars(save, mode) {
  const list = (save && save.stars && save.stars[mode]) || [];
  return list.reduce((sum, s) => sum + (s || 0), 0);
}
