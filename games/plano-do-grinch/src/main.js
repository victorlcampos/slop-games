// Main game controller: wires Three.js 3D engine, bilingual rhyming narrator,
// Web Audio soundscape, slopkit i18n/save/sound, and all 18 puzzles across 3 age tiers.

import { mountLangPicker, bindText } from 'slopkit/langpicker';
import { i18n, t } from './i18n.js';
import { createProgressStore, totalStars, CHAPTER_COUNT } from './save.js';
import { createAudio } from './audio.js';
import { createNarrator } from './narration.js';
import { CHAPTERS, createPuzzle, getChapter } from './puzzles/catalog.js';
import { STOCKING_META } from './puzzles/stockings.js';
import { createCinemaEngine } from './render/cinema.js';

const $ = (id) => document.getElementById(id);

// Prevent accidental iOS Safari pinch-zoom from breaking the canvas viewport.
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

// Bind slopkit bilingual UI & language picker right away.
bindText(i18n);
mountLangPicker(i18n, { width: 30 });

const applyTitle = () => {
  document.title = t('page.title');
};
applyTitle();

const canvas = $('canvas');

const vault = createProgressStore(i18n);
let save = vault.load();
const audio = createAudio();

let engine;
const narrator = createNarrator({
  i18n,
  sound: audio.sound,
  onSpeakingChange(isSpeaking) {
    audio.setDucking(isSpeaking);
    if (engine) engine.grinch.setSpeaking(isSpeaking);
    $('btn-replay-voice').classList.toggle('speaking', isSpeaking);
    const modalSpeak = document.querySelector('[data-modal-speak]');
    if (modalSpeak) modalSpeak.classList.toggle('speaking', isSpeaking);
  },
});

// Feed real-time voice amplitude into the CGI Grinch so he bounces to every syllable & chuckle!
function syncVoiceEnergy() {
  if (engine && narrator.speaking) {
    engine.grinch.setVoiceEnergy(narrator.getAmplitude());
  } else if (engine) {
    engine.grinch.setVoiceEnergy(0);
  }
  requestAnimationFrame(syncVoiceEnergy);
}
requestAnimationFrame(syncVoiceEnergy);

// ---- App State
const app = {
  phase: 'menu', // 'menu' | 'prologue' | 'intro' | 'playing' | 'win' | 'epilogue'
  mode: save.mode || 'kids',
  chapterIndex: 0,
  stanzaIndex: 0,
  puzzle: null,
  currentRhymeKey: 'menu.teaser',
  currentRhymeValues: null,
  idleTimer: null,
  wrongStreak: 0,
  cheerIdx: 0,
  nudgeIdx: 0,
};

const SVG_SPEAKER_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9 9 0 0 1 0 13"/></svg>';
const SVG_SPEAKER_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';

function updateSoundIcon() {
  $('btn-sound').innerHTML = audio.sound.on ? SVG_SPEAKER_ON : SVG_SPEAKER_OFF;
}
updateSoundIcon();

function updateMenuStars() {
  for (const mode of ['kids', 'tweens', 'adults']) {
    const el = $(`stars-${mode}`);
    if (el) el.textContent = t('hud.starsCount', { n: totalStars(save, mode) });
  }
}
updateMenuStars();

function setRhymeBar(key, values = null, { speak = false, voiceKey = null } = {}) {
  app.currentRhymeKey = key;
  app.currentRhymeValues = values;
  const text = key ? t(key, values) : '';
  $('rhyme-text').textContent = text;
  if (speak && (voiceKey || key)) {
    narrator.speakKey(voiceKey || key, { mode: app.mode, fallbackText: text });
  }
}

function nextCheer() {
  const n = (app.cheerIdx++ % 4) + 1;
  return `react.cheer.${n}`;
}

function nextNudge() {
  const n = (app.nudgeIdx++ % 4) + 1;
  return `react.nudge.${n}`;
}

function clearIdleScaffold() {
  if (app.idleTimer) {
    clearTimeout(app.idleTimer);
    app.idleTimer = null;
  }
}

/** Vygotskyan automatic gentle scaffolding for 3-4yo after 6s pause or 2 mis-taps. */
function armKidsScaffold() {
  clearIdleScaffold();
  if (app.phase !== 'playing' || app.mode !== 'kids' || !app.puzzle || app.puzzle.state.won) return;
  app.idleTimer = setTimeout(() => {
    if (app.phase !== 'playing' || app.mode !== 'kids' || !app.puzzle || app.puzzle.state.won) return;
    const hint = app.puzzle.getHint();
    if (hint) {
      engine.board.highlightHint(hint);
      engine.max.bounce(1.0);
      setRhymeBar('react.nudge.2', null, { speak: true });
    }
  }, 6000);
}

// ---- Contextual Dock Rendering (Rotate, Balance, Clues, D-Pad, Grinch/Max Switch)
function renderDock() {
  const dock = $('puzzle-dock');
  const rulesEl = $('dock-rules');
  const cluesEl = $('dock-clues');
  const actionsEl = $('dock-actions');
  rulesEl.innerHTML = '';
  cluesEl.innerHTML = '';
  actionsEl.innerHTML = '';
  cluesEl.hidden = true;

  if (app.phase !== 'playing' || !app.puzzle) {
    dock.hidden = true;
    return;
  }

  const st = app.puzzle.state;
  dock.hidden = false;

  // Show compact moves/par pill inside the dock for non-kids modes so top bar stays single-row!
  $('hud-room').textContent = t('hud.chapter', { n: app.chapterIndex + 1 });
  $('hud-moves').hidden = true;
  if (app.mode !== 'kids') {
    const mChip = document.createElement('span');
    mChip.className = 'rule-chip';
    const par = st.def.par;
    mChip.textContent = par
      ? t('hud.moves', { m: st.moves, p: par })
      : t('hud.movesSimple', { m: st.moves });
    rulesEl.appendChild(mChip);
  }
  $('btn-undo').hidden = app.mode === 'kids';
  $('btn-reset').hidden = app.mode === 'kids';

  if (st.family === 'pack' && st.kind === 'poly') {
    const def = st.def;
    if (def.rule === 'balance') {
      const c = st.constraints;
      const chip = document.createElement('span');
      const balanced = c.leftWeight > 0 && c.leftWeight === c.rightWeight;
      chip.className = `rule-chip ${balanced ? 'ok' : ''}`;
      chip.textContent = t('hud.weightBalance', { l: c.leftWeight, r: c.rightWeight });
      rulesEl.appendChild(chip);
    } else if (def.rule === 'fragileEdge') {
      const chip = document.createElement('span');
      chip.className = `rule-chip ${st.constraints.fragileOk ? 'ok' : 'warn'}`;
      chip.textContent = t('hud.fragileRule');
      rulesEl.appendChild(chip);
    } else if (def.rule === 'noAdjacentBells') {
      const chip = document.createElement('span');
      const bad = st.constraints.bellConflicts.length > 0;
      chip.className = `rule-chip ${bad ? 'warn' : 'ok'}`;
      chip.textContent = t('hud.bellRule');
      rulesEl.appendChild(chip);
    } else {
      const chip = document.createElement('span');
      chip.className = 'rule-chip';
      chip.textContent = t('hud.packTapRule');
      rulesEl.appendChild(chip);
    }

    const rotBtn = document.createElement('button');
    rotBtn.type = 'button';
    rotBtn.className = 'btn';
    rotBtn.textContent = `↻ ${t('hud.rotate')}`;
    rotBtn.addEventListener('click', () => {
      audio.unlock();
      const res = app.puzzle.rotateSelected();
      if (res.ok) {
        audio.playRotate();
        engine.board.syncVisuals();
        engine.board.highlightHint(null);
        renderDock();
        if (res.won) handleWin();
      }
    });
    actionsEl.appendChild(rotBtn);
  } else if (st.family === 'slide' && st.kind === 'iceSlide') {
    const def = st.def;
    if (def.coop) {
      const swBtn = document.createElement('button');
      swBtn.type = 'button';
      swBtn.className = 'btn';
      const whoName = st.activeActor === 'grinch' ? t('hud.grinch') : t('hud.max');
      swBtn.textContent = `🐾 ${t('hud.switchHero', { who: whoName })}`;
      swBtn.addEventListener('click', () => {
        audio.unlock();
        const next = st.activeActor === 'grinch' ? 'max' : 'grinch';
        app.puzzle.selectActor(next);
        if (next === 'max') { audio.playBark(); engine.max.bounce(0.9); }
        else audio.playRotate();
        engine.board.syncVisuals();
        renderDock();
      });
      actionsEl.appendChild(swBtn);
    } else if (def.creaky && def.creaky.length) {
      const chip = document.createElement('span');
      chip.className = 'rule-chip';
      chip.textContent = t('hud.creakyRule');
      rulesEl.appendChild(chip);
    }

    // Compact ergonomic D-pad for one-tap directional slides (alongside swipe!).
    const dpad = document.createElement('div');
    dpad.className = 'dpad';
    for (const [dir, icon] of [['up', '▲'], ['left', '◀'], ['down', '▼'], ['right', '▶']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = dir;
      b.textContent = icon;
      b.setAttribute('aria-label', dir);
      b.addEventListener('click', () => performSlide(dir));
      dpad.appendChild(b);
    }
    actionsEl.appendChild(dpad);
  } else if (st.family === 'lights' && st.kind === 'colorSort') {
    const targetColor = app.puzzle.currentColor();
    if (targetColor) {
      const chip = document.createElement('span');
      chip.className = 'rule-chip ok';
      chip.textContent = t('kids.colorPrompt', { color: t(`color.${targetColor}`) });
      rulesEl.appendChild(chip);
    }
  } else if (st.family === 'lights' && st.kind === 'lightsOut') {
    const chip = document.createElement('span');
    chip.className = 'rule-chip';
    chip.textContent = t('hud.lightsRule');
    rulesEl.appendChild(chip);
  } else if (st.family === 'stockings' && st.kind === 'deduction') {
    cluesEl.hidden = false;
    const lang = i18n.lang;
    st.def.clues.forEach((clue, idx) => {
      const ok = st.clueStatus[idx];
      const pill = document.createElement('span');
      pill.className = `clue-pill ${ok ? 'ok' : ''}`;
      const labelA = STOCKING_META[clue.a]?.name[lang] || clue.a;
      const labelB = clue.b ? (STOCKING_META[clue.b]?.name[lang] || clue.b) : '';
      const txt = t(`clue.${clue.type}`, { a: labelA, b: labelB, pos: clue.pos, d: clue.d });
      pill.textContent = `${ok ? '✅' : '▫️'} ${txt}`;
      cluesEl.appendChild(pill);
    });
  } else if (st.family === 'stockings' && st.kind === 'pairsAndPattern') {
    const chip = document.createElement('span');
    chip.className = 'rule-chip ok';
    chip.textContent = st.stage === 'pairs' ? t('kids.pairsPrompt') : t('kids.ababPrompt');
    rulesEl.appendChild(chip);
  }
}

// ---- Story Overlays (Prologue, Chapter Intro, Victory, Epilogue)
function showStoryCard({ kicker, title, verseKey, dots = null, stars = 0, extra = '', actions = [], speak = true }) {
  const overlay = $('story-overlay');
  overlay.hidden = false;
  $('story-kicker').textContent = kicker || '';
  $('story-kicker').hidden = !kicker;
  $('story-title').textContent = title || '';
  $('story-stars').hidden = !(stars > 0);
  if (stars > 0) {
    $('story-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars) + (extra ? ` · ${extra}` : '');
  }
  const verseText = verseKey ? t(verseKey) : '';
  $('story-verse').textContent = verseText;

  const dotsEl = $('story-dots');
  dotsEl.innerHTML = '';
  if (dots && dots.total > 1) {
    dotsEl.hidden = false;
    for (let i = 0; i < dots.total; i++) {
      const d = document.createElement('span');
      d.className = `story-dot ${i === dots.active ? 'active' : ''}`;
      dotsEl.appendChild(d);
    }
  } else {
    dotsEl.hidden = true;
  }

  const actionsEl = $('story-actions');
  actionsEl.innerHTML = '';

  // Giant pixel-centered SVG replay-voice button right inside every story card!
  const listenBtn = document.createElement('button');
  listenBtn.type = 'button';
  listenBtn.className = 'icon-btn gold';
  listenBtn.dataset.modalSpeak = '1';
  listenBtn.innerHTML = SVG_SPEAKER_ON;
  listenBtn.title = t('hud.listen');
  listenBtn.setAttribute('aria-label', t('hud.listen'));
  if (app.mode === 'kids') {
    listenBtn.style.width = '68px';
    listenBtn.style.height = '68px';
    listenBtn.style.minWidth = '68px';
    listenBtn.style.minHeight = '68px';
    const svg = listenBtn.querySelector('svg');
    if (svg) { svg.style.width = '32px'; svg.style.height = '32px'; }
  }
  listenBtn.addEventListener('click', () => {
    audio.unlock();
    narrator.speakKey(verseKey, { mode: app.mode, fallbackText: t(verseKey) });
  });
  actionsEl.appendChild(listenBtn);

  for (const act of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${act.secondary ? 'secondary' : ''}`;
    b.textContent = act.label;
    b.addEventListener('click', () => {
      audio.unlock();
      act.onClick();
    });
    actionsEl.appendChild(b);
  }

  if (speak && verseKey) {
    narrator.speakKey(verseKey, { mode: app.mode, fallbackText: verseText });
  }
}

function hideStoryCard() {
  $('story-overlay').hidden = true;
}

// ---- Phase Transitions
function showMenu() {
  clearIdleScaffold();
  narrator.stop();
  app.phase = 'menu';
  app.puzzle = null;
  hideStoryCard();
  $('chapters-overlay').hidden = true;
  $('screen-menu').hidden = false;
  $('puzzle-dock').hidden = true;
  $('rhyme-bar').hidden = false;
  $('rhyme-bar').classList.remove('kids-big');
  $('topbar').classList.add('menu-mode');
  $('btn-home').hidden = true;
  $('btn-chapters').hidden = true;
  $('hud-room').hidden = true;
  $('hud-moves').hidden = true;
  $('btn-undo').hidden = true;
  $('btn-reset').hidden = true;
  $('btn-hint').hidden = true;

  engine.setSceneMode('menu');
  engine.board.mount(null, app.mode);
  engine.grinch.setSantaHat(false);
  engine.grinch.setHoldingCookie(true);
  engine.grinch.setHeartSize(0);
  engine.grinch.setMood('scheming');

  updateMenuStars();
  setRhymeBar('menu.teaser', null, { speak: false });
}

function startMode(mode) {
  audio.unlock();
  narrator.warmUp();
  audio.startMusic();
  audio.playSnap();
  app.mode = mode;
  save.mode = mode;
  vault.save(save);
  narrator.setMode(mode);

  $('screen-menu').hidden = true;
  $('topbar').classList.remove('menu-mode');
  $('btn-home').hidden = false;
  $('btn-chapters').hidden = false;
  $('rhyme-bar').classList.toggle('kids-big', mode === 'kids');

  app.chapterIndex = 0;
  if (!save.seenPrologue[mode]) {
    startPrologue(0);
  } else {
    startChapterIntro(0);
  }
}

function startPrologue(idx) {
  app.phase = 'prologue';
  app.stanzaIndex = idx;
  $('rhyme-bar').hidden = true;
  $('puzzle-dock').hidden = true;
  $('hud-room').hidden = true;
  $('hud-moves').hidden = true;
  $('btn-undo').hidden = true;
  $('btn-reset').hidden = true;
  $('btn-hint').hidden = true;

  engine.setSceneMode('prologue');
  engine.grinch.setHoldingCookie(idx === 1);
  engine.grinch.setSantaHat(idx === 2);
  engine.grinch.setHeartSize(0);
  engine.grinch.setMood(idx === 0 ? 'scheming' : 'giggle');
  if (idx === 2) {
    audio.playBark();
    engine.max.bounce(1.5);
  }

  const isLast = idx >= 2;
  showStoryCard({
    kicker: t('game.kicker'),
    title: t('game.title'),
    verseKey: `story.prologue.${idx + 1}`,
    dots: { active: idx, total: 3 },
    actions: [
      {
        label: isLast ? t('hud.playRoom') : t('hud.next'),
        onClick: () => {
          if (isLast) {
            save.seenPrologue[app.mode] = true;
            vault.save(save);
            startChapterIntro(0);
          } else {
            startPrologue(idx + 1);
          }
        },
      },
      {
        label: t('hud.skip'),
        secondary: true,
        onClick: () => {
          save.seenPrologue[app.mode] = true;
          vault.save(save);
          startChapterIntro(0);
        },
      },
    ],
  });
}

function startChapterIntro(chapterIndex) {
  clearIdleScaffold();
  app.phase = 'intro';
  app.chapterIndex = chapterIndex;
  const ch = getChapter(chapterIndex);
  $('rhyme-bar').hidden = true;
  $('puzzle-dock').hidden = true;
  $('hud-room').hidden = false;
  $('hud-room').textContent = t('hud.chapter', { n: ch.id });
  $('hud-moves').hidden = true;
  $('btn-undo').hidden = true;
  $('btn-reset').hidden = true;
  $('btn-hint').hidden = true;

  engine.setSceneMode(ch.roomTheme);
  engine.grinch.setSantaHat(chapterIndex >= 1);
  engine.grinch.setHoldingCookie(chapterIndex === 1);
  engine.grinch.setHeartSize(0);
  engine.grinch.setMood('scheming');

  // Pre-mount the 3D puzzle stage behind the storybook intro card!
  app.puzzle = createPuzzle(chapterIndex, app.mode);
  engine.board.mount(app.puzzle, app.mode);

  showStoryCard({
    kicker: t('hud.chapter', { n: ch.id }),
    title: t(`ch.${ch.id}.title`),
    verseKey: `ch.${ch.id}.intro`,
    actions: [
      {
        label: t('hud.playRoom'),
        onClick: () => enterGameplay(),
      },
    ],
  });
}

function enterGameplay() {
  hideStoryCard();
  app.phase = 'playing';
  app.wrongStreak = 0;
  audio.resetCombo();
  const ch = getChapter(app.chapterIndex);

  $('rhyme-bar').hidden = false;
  $('btn-hint').hidden = false;
  engine.grinch.setHoldingCookie(app.chapterIndex === 1);
  engine.grinch.setMood(app.chapterIndex === 5 ? 'happy' : 'scheming');
  engine.max.bounce(0.9);

  // Keep bottom rhyme ribbon sleek (1-2 lines) during gameplay so the 3D board & dock shine!
  // Tapping the 🔊 button replays the full chapter rhyme aloud anytime!
  const shortLine = (key) => {
    const full = t(key);
    const lines = full.split('\n');
    return lines.length >= 2 ? `${lines[0]}\n${lines[1]}` : full;
  };
  if (app.mode === 'kids') {
    setRhymeBar(`ch.${ch.id}.kidsHint`, null, { speak: true });
  } else {
    app.currentRhymeKey = `ch.${ch.id}.intro`;
    app.currentRhymeValues = null;
    $('rhyme-text').textContent = shortLine(`ch.${ch.id}.intro`);
    // Play a cheeky Grinch chuckle or grumble as he sneaks into the room!
    const roomCues = ['sfx.grinch.laugh1', 'sfx.grinch.yum', 'sfx.grinch.grumble', 'sfx.grinch.laugh2', 'sfx.grinch.laugh1', 'sfx.grinch.laugh2'];
    narrator.playGrinchCue(roomCues[app.chapterIndex % roomCues.length]);
  }
  renderDock();
  armKidsScaffold();
}

function handleWin() {
  clearIdleScaffold();
  app.phase = 'win';
  const ch = getChapter(app.chapterIndex);
  const earnedStars = app.puzzle ? app.puzzle.stars() : 3;

  if (earnedStars > (save.stars[app.mode][app.chapterIndex] || 0)) {
    save.stars[app.mode][app.chapterIndex] = earnedStars;
    vault.save(save);
  }

  audio.playWinFanfare();
  engine.grinch.setMood('happy', 3.0);
  engine.max.bounce(2.2);
  engine.room.pulseSack(0xffdf4d);
  engine.room.burst(0, 1.8, 0.8, { count: 48, spread: 3.4 });

  $('rhyme-bar').hidden = true;
  $('puzzle-dock').hidden = true;
  $('btn-undo').hidden = true;
  $('btn-reset').hidden = true;
  $('btn-hint').hidden = true;

  const isFinalRoom = app.chapterIndex >= CHAPTER_COUNT - 1;
  let extra = '';
  if (app.mode !== 'kids' && app.puzzle) {
    if (app.puzzle.state.hintsUsed > 0) extra = t('hud.withHint');
    else if (earnedStars === 3) extra = t('hud.perfectPar');
  }

  setTimeout(() => {
    if (app.phase !== 'win') return;
    showStoryCard({
      kicker: t('hud.chapter', { n: ch.id }),
      title: t(`ch.${ch.id}.title`),
      verseKey: `ch.${ch.id}.win`,
      stars: earnedStars,
      extra,
      actions: [
        {
          label: isFinalRoom ? t('hud.seeEnding') : t('hud.nextRoom'),
          onClick: () => {
            if (isFinalRoom) startEpilogue(0);
            else startChapterIntro(app.chapterIndex + 1);
          },
        },
        {
          label: t('hud.replayRoom'),
          secondary: true,
          onClick: () => startChapterIntro(app.chapterIndex),
        },
      ],
    });
  }, 620);
}

function startEpilogue(idx) {
  clearIdleScaffold();
  app.phase = 'epilogue';
  app.stanzaIndex = idx;
  $('rhyme-bar').hidden = true;
  $('puzzle-dock').hidden = true;
  $('hud-room').hidden = true;
  $('hud-moves').hidden = true;
  $('btn-undo').hidden = true;
  $('btn-reset').hidden = true;
  $('btn-hint').hidden = true;

  engine.setSceneMode('epilogue');
  engine.board.mount(null, app.mode);
  engine.grinch.setSantaHat(false);
  engine.grinch.setHoldingCookie(idx === 2);

  if (idx === 0) {
    engine.grinch.setMood('surprised');
    engine.grinch.setHeartSize(0);
  } else if (idx === 1) {
    engine.grinch.setMood('touched');
    engine.grinch.setHeartSize(1);
    audio.playHeartbeat(1);
  } else {
    // Climax: the Grinch's heart grows 1 -> 2 -> 3 sizes!!
    save.epilogueDone[app.mode] = true;
    vault.save(save);
    engine.grinch.setMood('heartGrown', 5);
    engine.grinch.setHeartSize(1);
    audio.playHeartbeat(1);
    setTimeout(() => {
      if (app.phase !== 'epilogue') return;
      engine.grinch.setHeartSize(2);
      audio.playHeartbeat(2);
      engine.room.burst(0, 1.8, 0.2, { count: 28, color: 0xff3b5c, spread: 2.4 });
    }, 800);
    setTimeout(() => {
      if (app.phase !== 'epilogue') return;
      engine.grinch.setHeartSize(3);
      audio.playHeartbeat(3);
      audio.playWinFanfare();
      engine.max.bounce(3.0);
      engine.room.burst(0, 2.0, 0.3, { count: 58, color: 0xffdf4d, spread: 3.8 });
    }, 1650);
  }

  const isLast = idx >= 2;
  showStoryCard({
    kicker: isLast ? '❤️ ❤️ ❤️' : t('game.title'),
    title: isLast ? t('hud.heartGrew') : t('game.title'),
    verseKey: `story.epilogue.${idx + 1}`,
    dots: { active: idx, total: 3 },
    actions: isLast
      ? [
          { label: t('hud.chooseMode'), onClick: () => showMenu() },
          { label: t('hud.playAgain'), secondary: true, onClick: () => startChapterIntro(0) },
        ]
      : [{ label: t('hud.next'), onClick: () => startEpilogue(idx + 1) }],
  });
}

// ---- Interaction Handlers (3D Taps, Drags, Swipes)
function gentleMiss(obj, customKey = null) {
  audio.playNudge();
  engine.board.wobble(obj);
  engine.grinch.setMood('giggle', 0.8);
  app.wrongStreak++;
  setRhymeBar(customKey || nextNudge(), null, { speak: app.mode === 'kids' });
  if (app.mode === 'kids' && app.wrongStreak >= 2 && app.puzzle) {
    const hint = app.puzzle.getHint();
    if (hint) engine.board.highlightHint(hint);
  }
  armKidsScaffold();
}

function performSlide(dir) {
  if (app.phase !== 'playing' || !app.puzzle || app.puzzle.state.kind !== 'iceSlide') return;
  audio.unlock();
  const res = app.puzzle.slide(dir);
  if (!res.ok) {
    audio.playNudge();
    return;
  }
  engine.board.highlightHint(null);
  engine.board.addSlideTrail(res.path);
  engine.grinch.react('slide', dir);
  audio.playSlide();
  if (res.newlyPopped.length) audio.playCreak();
  if (res.newlyCollected.length) {
    audio.playCrunch();
    engine.grinch.setMood('happy', 1.1);
    engine.max.bounce(1.15);
    engine.room.pulseSack(0xffdf4d);
    const cheerKey = nextCheer();
    setRhymeBar(cheerKey, null, { speak: false });
    narrator.playGrinchCue(app.chapterIndex === 1 ? 'sfx.grinch.yum' : cheerKey);
  }
  engine.board.syncVisuals();
  renderDock();
  if (res.won) handleWin();
}

function handleInteract(ev) {
  audio.unlock();

  // Direct playful tap on Grinch or Max works in ANY room (and even on the menu)!
  if (ev.kind === 'tapGrinch') {
    engine.grinch.react('tap');
    engine.room.burst(ev.cx, ev.cy, 0, { count: 20, spread: 160 });
    const tapCues = ['sfx.grinch.laugh1', 'sfx.grinch.yum', 'sfx.grinch.laugh2', 'sfx.grinch.grumble'];
    narrator.playGrinchCue(tapCues[app.cheerIdx++ % tapCues.length]);
    return;
  }
  if (ev.kind === 'tapMax') {
    engine.max.bounce(1.5);
    audio.playBark();
    engine.room.burst(ev.cx, ev.cy, 0, { count: 18, spread: 150 });
    return;
  }

  if (app.phase !== 'playing' || !app.puzzle) return;

  const st = app.puzzle.state;
  engine.board.highlightHint(null);
  armKidsScaffold();

  // ---- Family 1A: Preschool Silhouette/Shape Match
  if (st.family === 'pack' && st.kind === 'match') {
    if (ev.kind === 'matchPiece') {
      // Double-tapping an already-selected piece smoothly snaps it to its match for tiny fingers!
      if (st.selected === ev.id) {
        const res = app.puzzle.tryPlace(ev.id, ev.id);
        if (res.ok) onMatchSuccess(ev.object, res.won);
        return;
      }
      app.puzzle.selectPiece(ev.id);
      audio.playRotate();
      engine.board.syncVisuals();
      return;
    }
    if (ev.kind === 'matchSlot' || ev.kind === 'matchDrop') {
      const pid = ev.pieceId || st.selected;
      if (!pid) {
        // Auto-highlight the matching loose piece if toddler taps a glowing slot first!
        engine.board.highlightHint({ pieceId: ev.slotId || ev.id, slotId: ev.slotId || ev.id });
        audio.playRotate();
        return;
      }
      const res = app.puzzle.tryPlace(pid, ev.slotId || ev.id);
      if (res.ok) {
        onMatchSuccess(ev.object, res.won);
      } else {
        gentleMiss(ev.object);
      }
    }
    return;
  }

  // ---- Family 1B: Strategic Polyomino Packing
  if (st.family === 'pack' && st.kind === 'poly') {
    if (ev.kind === 'polyPiece') {
      if (ev.placed) {
        // Tapping a placed piece picks it up so it can be repositioned or rotated.
        app.puzzle.removePiece(ev.id);
        audio.playRotate();
      } else if (st.selected === ev.id) {
        // Tapping the already-selected docked piece rotates it 90°!
        app.puzzle.rotateSelected();
        audio.playRotate();
      } else {
        app.puzzle.selectPiece(ev.id);
        audio.playRotate();
      }
      engine.board.syncVisuals();
      renderDock();
      return;
    }
    if (ev.kind === 'polyCell' || ev.kind === 'polyDrop') {
      const pid = ev.pieceId || st.selected;
      const existing = app.puzzle.pieceAtCell(ev.col, ev.row);
      if (existing && ev.kind === 'polyCell' && existing !== pid) {
        app.puzzle.removePiece(existing);
        audio.playRotate();
        engine.board.syncVisuals();
        renderDock();
        return;
      }
      const res = app.puzzle.placeAt(ev.col, ev.row, pid);
      if (res.ok) {
        audio.playSnap();
        engine.board.triggerBurstOnObject(ev.object);
        engine.board.syncVisuals();
        renderDock();
        if (res.constraints.bellConflicts.length) {
          audio.playBellJingle();
          setRhymeBar('hud.bellRule', null, { speak: false });
        } else if (res.constraints.allPlaced && !res.constraints.ruleOk) {
          audio.playNudge();
          const ruleKey = st.def.rule === 'balance' ? 'hud.balanceRule' : 'hud.fragileRule';
          setRhymeBar(ruleKey, null, { speak: false });
        } else {
          engine.grinch.setMood('happy', 0.8);
          setRhymeBar(nextCheer(), null, { speak: false });
        }
        if (res.won) handleWin();
      } else {
        gentleMiss(ev.object);
      }
    }
    return;
  }

  // ---- Family 2A: Cap 2 Kids Cookie Counting 1-2-3
  if (st.family === 'slide' && st.kind === 'tapCount' && ev.kind === 'tapItem') {
    const res = app.puzzle.tapItem(ev.id);
    if (res.ok) {
      app.wrongStreak = 0;
      audio.playCrunch();
      engine.board.triggerBurstOnObject(ev.object, 0xffdf4d);
      engine.room.pulseSack(0xffdf4d);
      engine.grinch.setMood('happy', 1.2);
      engine.max.bounce(1.0);
      engine.board.syncVisuals();
      setRhymeBar(`count.${res.count}`, null, { speak: true });
      if (res.won) handleWin();
    } else if (res.distraction) {
      gentleMiss(ev.object, `yuck.${res.distraction}`);
    }
    return;
  }

  // ---- Family 2B: Cap 6 Kids Size Seriation + Grand Star
  if (st.family === 'slide' && st.kind === 'sizeOrder' && ev.kind === 'tapItem') {
    const res = app.puzzle.tapItem(ev.id);
    if (res.ok) {
      app.wrongStreak = 0;
      audio.playSnap();
      engine.board.triggerBurstOnObject(ev.object, 0xffdf4d);
      engine.room.pulseSack(0xffdf4d);
      engine.grinch.setMood('happy', 1.2);
      engine.max.bounce(1.1);
      engine.board.syncVisuals();
      if (res.isStar) {
        handleWin();
      } else {
        setRhymeBar(`size.${res.step}`, null, { speak: true });
      }
    } else {
      gentleMiss(ev.object, 'size.wrong');
      if (res.expectedId) engine.board.highlightHint({ itemId: res.expectedId });
    }
    return;
  }

  // ---- Family 2C: Strategic Waxed-Floor Ice Slider (tap actor or tap direction!)
  if (st.family === 'slide' && st.kind === 'iceSlide') {
    if (ev.kind === 'selectActor') {
      if (app.puzzle.selectActor(ev.actor)) {
        if (ev.actor === 'max') { audio.playBark(); engine.max.bounce(0.9); }
        else audio.playRotate();
        engine.board.syncVisuals();
        renderDock();
      }
      return;
    }
    if (ev.kind === 'slideCell') {
      const pos = st.activeActor === 'max' ? st.snap.max : st.snap.grinch;
      const dc = ev.col - pos[0];
      const dr = ev.row - pos[1];
      if (dc === 0 && dr === 0) return;
      const dir = Math.abs(dc) >= Math.abs(dr)
        ? (dc > 0 ? 'right' : 'left')
        : (dr > 0 ? 'down' : 'up');
      performSlide(dir);
    }
    return;
  }

  // Tapping the glowing Magic Sack in Cap 3 Kids replays the target color & highlights a matching bulb!
  if (ev.kind === 'tapSack' && app.puzzle && app.puzzle.state.family === 'lights' && app.puzzle.state.kind === 'colorSort') {
    const col = app.puzzle.currentColor();
    engine.room.pulseSack();
    engine.room.burst(ev.cx, ev.cy, 0, { count: 20, spread: 150 });
    audio.playRotate();
    const hint = app.puzzle.getHint();
    if (hint) engine.board.highlightHint(hint);
    if (col) {
      setRhymeBar('kids.colorPrompt', { color: t(`color.${col}`) }, {
        speak: true,
        voiceKey: `kids.color.${col}`,
      });
    }
    return;
  }

  // ---- Family 3A: Tree of Lights
  if (st.family === 'lights' && ev.kind === 'bulb') {
    const res = app.puzzle.tapBulb(ev.index);
    if (res.ok) {
      app.wrongStreak = 0;
      audio.playBulb(st.kind === 'lightsOut' ? app.puzzle.isLit(ev.index) : false);
      engine.board.triggerBurstOnObject(ev.object, 0xffdf4d);
      engine.grinch.react('cheer');
      if (st.kind === 'lightsOut' && !app.puzzle.isLit(ev.index)) engine.max.bounce(0.8);
      engine.board.syncVisuals();
      renderDock();
      if (st.kind === 'colorSort') {
        engine.room.pulseSack();
        engine.grinch.setMood('happy', 1.0);
        if (res.roundCleared && res.nextColor) {
          setRhymeBar('kids.colorPrompt', { color: t(`color.${res.nextColor}`) }, {
            speak: true,
            voiceKey: `kids.color.${res.nextColor}`,
          });
        } else if (!res.won) {
          setRhymeBar(nextCheer(), null, { speak: true });
        }
      }
      if (res.won) handleWin();
    } else {
      gentleMiss(ev.object);
    }
    return;
  }

  // ---- Family 3B: Fireplace Stockings
  if (st.family === 'stockings') {
    if (st.kind === 'pairsAndPattern' && ev.kind === 'stockingSlot') {
      const res = app.puzzle.tapSlot(ev.index);
      if (res.ok) {
        app.wrongStreak = 0;
        engine.board.syncVisuals();
        renderDock();
        if (res.matched || res.won) {
          audio.playSnap();
          engine.board.triggerBurstOnObject(ev.object, 0xffdf4d);
          engine.room.pulseSack(0xffdf4d);
          engine.grinch.setMood('happy', 1.1);
          engine.max.bounce(1.0);
          if (res.stageCleared) {
            setRhymeBar('kids.ababPrompt', null, { speak: true });
          } else if (!res.won) {
            setRhymeBar(nextCheer(), null, { speak: true });
          }
          if (res.won) handleWin();
        } else {
          audio.playRotate();
        }
      } else {
        gentleMiss(ev.object);
        engine.board.syncVisuals();
      }
      return;
    }

    if (st.kind === 'deduction' && ev.kind === 'stockingHook') {
      const prevOk = st.clueStatus ? st.clueStatus.filter(Boolean).length : 0;
      const res = app.puzzle.tapHook(ev.index);
      if (res.ok) {
        if (res.swapped) {
          audio.playSwap();
          const newOk = st.clueStatus ? st.clueStatus.filter(Boolean).length : 0;
          if (newOk > prevOk) {
            engine.grinch.react('cheer');
            engine.max.bounce(1.1);
          }
        } else {
          audio.playRotate();
        }
        engine.board.syncVisuals();
        renderDock();
        if (res.won) handleWin();
      }
    }
  }
}

function onMatchSuccess(obj, won) {
  app.wrongStreak = 0;
  audio.playSnap();
  engine.board.triggerBurstOnObject(obj, 0xffdf4d);
  engine.room.pulseSack(0xffdf4d);
  engine.grinch.setMood('happy', 1.1);
  engine.max.bounce(1.0);
  engine.board.syncVisuals();
  if (!won) setRhymeBar(nextCheer(), null, { speak: true });
  else handleWin();
}

// ---- Boot the 60 FPS 2.5D CGI Cinema Engine
engine = createCinemaEngine(canvas, {
  onInteract: handleInteract,
  onSwipe: (dir) => performSlide(dir),
});
engine.start();

// ---- Wire DOM Buttons
for (const card of document.querySelectorAll('.mode-card')) {
  card.addEventListener('click', () => startMode(card.dataset.mode));
}

$('btn-sound').addEventListener('click', () => {
  audio.unlock();
  const on = audio.sound.toggle();
  updateSoundIcon();
  if (!on) narrator.stop();
});

$('btn-replay-voice').addEventListener('click', () => {
  audio.unlock();
  narrator.warmUp();
  if (app.currentRhymeKey) {
    let vKey = app.currentRhymeKey;
    if (vKey === 'kids.colorPrompt' && app.puzzle && app.puzzle.currentColor) {
      vKey = `kids.color.${app.puzzle.currentColor()}`;
    }
    narrator.speakKey(vKey, { mode: app.mode, fallbackText: t(app.currentRhymeKey, app.currentRhymeValues) });
  } else {
    narrator.replay();
  }
});

$('btn-home').addEventListener('click', () => {
  audio.unlock();
  showMenu();
});

$('btn-undo').addEventListener('click', () => {
  audio.unlock();
  if (app.puzzle && app.puzzle.undo()) {
    audio.playRotate();
    engine.board.highlightHint(null);
    engine.board.syncVisuals();
    renderDock();
  }
});

$('btn-reset').addEventListener('click', () => {
  audio.unlock();
  if (app.puzzle) {
    app.puzzle.reset();
    audio.playNudge();
    engine.board.highlightHint(null);
    engine.board.syncVisuals();
    renderDock();
  }
});

$('btn-hint').addEventListener('click', () => {
  audio.unlock();
  if (!app.puzzle || app.puzzle.state.won) return;
  const hint = app.puzzle.getHint();
  if (!hint) return;
  audio.playBark();
  engine.max.bounce(1.3);
  engine.grinch.setMood('curious');

  if (app.puzzle.state.kind === 'poly' && hint.pieceId) {
    // Select and orient the hinted piece so the glowing target cell is crystal clear!
    app.puzzle.selectPiece(hint.pieceId);
    if (hint.needsReplace) app.puzzle.reset();
    app.puzzle.state.rotations[hint.pieceId] = hint.rot;
    engine.board.syncVisuals();
  } else if (app.puzzle.state.kind === 'iceSlide' && hint.needsReset) {
    app.puzzle.reset();
    engine.board.syncVisuals();
  } else if (app.puzzle.state.kind === 'iceSlide' && hint.actor) {
    app.puzzle.selectActor(hint.actor);
    engine.board.syncVisuals();
  }

  engine.board.highlightHint(hint);
  renderDock();
  setRhymeBar('react.nudge.2', null, { speak: app.mode === 'kids' });
});

function openChaptersModal() {
  const grid = $('chapters-grid');
  grid.innerHTML = '';
  for (const ch of CHAPTERS) {
    const s = save.stars[app.mode][ch.index] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chapter-tile ${ch.index === app.chapterIndex ? 'active' : ''}`;
    btn.innerHTML = `<span>${ch.id}. ${t(`ch.${ch.id}.title`)}</span><small>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</small>`;
    btn.addEventListener('click', () => {
      $('chapters-overlay').hidden = true;
      startChapterIntro(ch.index);
    });
    grid.appendChild(btn);
  }
  $('chapters-overlay').hidden = false;
}

$('btn-chapters').addEventListener('click', () => {
  audio.unlock();
  openChaptersModal();
});
$('btn-close-chapters').addEventListener('click', () => {
  $('chapters-overlay').hidden = true;
});

// Keyboard support on desktop (Arrows / WASD for Ice-Slider, R for Rotate, Z for Undo)
addEventListener('keydown', (e) => {
  if (app.phase !== 'playing' || !app.puzzle) return;
  const keyMap = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  if (keyMap[e.code] && app.puzzle.state.kind === 'iceSlide') {
    e.preventDefault();
    performSlide(keyMap[e.code]);
  } else if (e.code === 'KeyR' && app.puzzle.state.kind === 'poly') {
    e.preventDefault();
    const res = app.puzzle.rotateSelected();
    if (res.ok) { audio.playRotate(); engine.board.syncVisuals(); renderDock(); }
  } else if ((e.code === 'KeyZ' || e.code === 'Backspace') && app.mode !== 'kids') {
    if (app.puzzle.undo()) { audio.playRotate(); engine.board.syncVisuals(); renderDock(); }
  }
});

// Live language switch refreshes every dynamic label, clue, and active story verse!
i18n.onChange(() => {
  applyTitle();
  updateMenuStars();
  if (app.currentRhymeKey) setRhymeBar(app.currentRhymeKey, app.currentRhymeValues, { speak: false });
  renderDock();
  if (app.phase === 'prologue') startPrologue(app.stanzaIndex);
  else if (app.phase === 'intro') startChapterIntro(app.chapterIndex);
  else if (app.phase === 'epilogue') startEpilogue(app.stanzaIndex);
});

showMenu();

// Debug / verification bridge (recommended by CLAUDE.md §2).
window.__game = {
  name: 'plano-do-grinch',
  i18n,
  engine,
  app,
  startMode,
  startChapterIntro,
  enterGameplay,
  startEpilogue,
  showMenu,
  get perf() {
    return {
      fps: engine.perf.fps,
      avgMs: Number(engine.perf.avgMs.toFixed(2)),
      dpr: engine.perf.dpr,
      drawCalls: engine.drawCalls,
      tier: engine.tier.name,
    };
  },
};
