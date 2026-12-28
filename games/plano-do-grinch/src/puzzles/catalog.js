// Complete catalog of all 18 puzzles (6 storybook chapters x 3 developmental modes).
// Every single strategic level is verified mathematically in test/logic.test.mjs.

import { createPackPuzzle } from './pack.js';
import { createSlidePuzzle } from './slide.js';
import { createLightsPuzzle } from './lights.js';
import { createStockingsPuzzle } from './stockings.js';

export const CHAPTERS = [
  {
    index: 0,
    id: 1,
    roomTheme: 'cave',
    family: 'pack',
    levels: {
      kids: {
        kind: 'match',
        trayTheme: 'sled',
        items: [
          { id: 'hat',     shape: 'hat',     color: '#dc2626', accent: '#ffffff', symbol: '⭐' },
          { id: 'lantern', shape: 'lantern', color: '#eab308', accent: '#fef08a', symbol: '☀️' },
          { id: 'antler',  shape: 'antler',  color: '#854d0e', accent: '#dc2626', symbol: '🌲' },
        ],
      },
      tweens: {
        kind: 'poly',
        trayTheme: 'sled',
        cols: 4,
        rows: 4,
        blocked: [[1, 1]],
        rule: 'none',
        par: 4,
        pieces: [
          { id: 'sack',    cells: [[0,0],[1,0],[2,0],[0,1]], color: '#dc2626', accent: '#fde047', symbol: '⭐', motif: 'gift' },
          { id: 'cane',    cells: [[0,0],[0,1],[0,2],[0,3]], color: '#ef4444', accent: '#ffffff', symbol: '🍬', motif: 'stripes' },
          { id: 'rope',    cells: [[1,0],[0,1],[1,1],[1,2]], color: '#16a34a', accent: '#fde047', symbol: '🌲', motif: 'plaid' },
          { id: 'lantern', cells: [[0,0],[0,1],[1,1]],       color: '#eab308', accent: '#fff7ed', symbol: '☀️', motif: 'dots' },
        ],
      },
      adults: {
        kind: 'poly',
        trayTheme: 'sled',
        cols: 4,
        rows: 5,
        blocked: [],
        rule: 'balance',
        par: 6,
        strictPar: true,
        // Verified balance solution: Left = A(3)+C(2)+D(1) = 6, Right = B(3)+E(2)+F(1) = 6.
        pieces: [
          { id: 'A', cells: [[0,0],[1,0],[2,0],[1,1]], color: '#dc2626', accent: '#fde047', symbol: '⭐', weight: 3, weightCellIndex: 3 },
          { id: 'B', cells: [[1,0],[0,1],[1,1]],       color: '#eab308', accent: '#fff7ed', symbol: '☀️', weight: 3, weightCellIndex: 0 },
          { id: 'C', cells: [[0,0],[0,1],[0,2]],       color: '#2563eb', accent: '#e0f2fe', symbol: '❄️', weight: 2, weightCellIndex: 1 },
          { id: 'D', cells: [[0,0],[1,0],[0,1]],       color: '#16a34a', accent: '#fef08a', symbol: '🌲', weight: 1, weightCellIndex: 0 },
          { id: 'E', cells: [[0,0],[0,1],[0,2]],       color: '#9333ea', accent: '#f3e8ff', symbol: '🔔', weight: 2, weightCellIndex: 1 },
          { id: 'F', cells: [[0,1],[1,1],[2,1],[2,0]], color: '#db2777', accent: '#fce7f3', symbol: '❤️', weight: 1, weightCellIndex: 2 },
        ],
      },
    },
  },

  {
    index: 1,
    id: 2,
    roomTheme: 'kitchen',
    family: 'slide',
    levels: {
      kids: {
        kind: 'tapCount',
        items: [
          { id: 'cookie1', isCookie: true,  kind: 'cookie',  pos: [-1.45, -0.55] },
          { id: 'slipper', isCookie: false, kind: 'slipper', pos: [ 0.05, -0.75] },
          { id: 'cookie2', isCookie: true,  kind: 'cookie',  pos: [ 1.45, -0.40] },
          { id: 'cookie3', isCookie: true,  kind: 'cookie',  pos: [-0.75,  0.75] },
          { id: 'sock',    isCookie: false, kind: 'sock',    pos: [ 0.95,  0.75] },
        ],
      },
      tweens: {
        kind: 'iceSlide',
        theme: 'kitchen',
        cols: 5,
        rows: 5,
        grinch: [0, 4],
        exit: [4, 0],
        walls: [[4, 4], [1, 3], [3, 2], [1, 1], [2, 0]],
        targets: [[0, 2], [4, 3], [3, 1]],
        creaky: [],
        rugs: [],
        par: 9,
      },
      adults: {
        kind: 'iceSlide',
        theme: 'kitchen',
        cols: 6,
        rows: 6,
        grinch: [0, 5],
        exit: [5, 0],
        walls: [[2, 0], [3, 2], [5, 5], [4, 1], [4, 4], [0, 1]],
        creaky: [[3, 0], [4, 3], [1, 5]],
        targets: [[2, 4], [3, 4], [2, 2], [1, 0]],
        rugs: [],
        par: 10,
        strictPar: true,
      },
    },
  },

  {
    index: 2,
    id: 3,
    roomTheme: 'tree',
    family: 'lights',
    levels: {
      kids: {
        kind: 'colorSort',
        rounds: ['red', 'gold', 'blue'],
        bulbs: [
          { x:  0.00, y:  1.45, color: 'gold', symbol: '☀️' },
          { x: -0.68, y:  0.78, color: 'red',  symbol: '⭐' },
          { x:  0.68, y:  0.78, color: 'blue', symbol: '❄️' },
          { x: -1.10, y:  0.02, color: 'blue', symbol: '❄️' },
          { x:  0.00, y:  0.06, color: 'red',  symbol: '⭐' },
          { x:  1.10, y:  0.02, color: 'gold', symbol: '☀️' },
          { x: -0.82, y: -0.82, color: 'gold', symbol: '☀️' },
          { x:  0.82, y: -0.82, color: 'red',  symbol: '⭐' },
        ],
      },
      tweens: {
        kind: 'lightsOut',
        bulbs: [
          { x:  0.00, y:  1.45, color: 'gold', symbol: '☀️' },
          { x: -0.78, y:  0.62, color: 'red',  symbol: '⭐' },
          { x:  0.78, y:  0.62, color: 'blue', symbol: '❄️' },
          { x: -1.25, y: -0.25, color: 'green', symbol: '🌲' },
          { x:  0.00, y: -0.15, color: 'gold', symbol: '☀️' },
          { x:  1.25, y: -0.25, color: 'red',  symbol: '⭐' },
          { x:  0.00, y: -1.00, color: 'blue', symbol: '❄️' },
        ],
        edges: [
          [0, 1], [0, 2],
          [1, 3], [1, 4],
          [2, 4], [2, 5],
          [3, 6], [4, 6], [5, 6],
        ],
        masterEdges: [],
        seedClicks: [0, 3, 5],
        par: 3,
      },
      adults: {
        kind: 'lightsOut',
        bulbs: [
          { x:  0.00, y:  1.52, color: 'gold',  symbol: '☀️' }, // 0 top star socket
          { x: -0.68, y:  0.88, color: 'red',   symbol: '⭐' }, // 1
          { x:  0.68, y:  0.88, color: 'blue',  symbol: '❄️' }, // 2
          { x: -1.20, y:  0.18, color: 'green', symbol: '🌲' }, // 3
          { x:  0.00, y:  0.22, color: 'gold',  symbol: '☀️' }, // 4
          { x:  1.20, y:  0.18, color: 'red',   symbol: '⭐' }, // 5
          { x: -1.45, y: -0.56, color: 'blue',  symbol: '❄️' }, // 6 bottom-left master corner
          { x: -0.48, y: -0.52, color: 'pink',  symbol: '❤️' }, // 7
          { x:  0.48, y: -0.52, color: 'green', symbol: '🌲' }, // 8
          { x:  1.45, y: -0.56, color: 'gold',  symbol: '☀️' }, // 9 bottom-right master corner
          { x:  0.00, y: -1.16, color: 'red',   symbol: '⭐' }, // 10 trunk jewel
        ],
        edges: [
          [0, 1], [0, 2],
          [1, 2], [1, 3], [1, 4],
          [2, 4], [2, 5],
          [3, 6], [3, 7],
          [4, 7], [4, 8],
          [5, 8], [5, 9],
          [6, 7], [8, 9],
          [7, 10], [8, 10],
          // Master gold wire linking top star directly to both bottom corners!
          [0, 6], [0, 9],
        ],
        masterEdges: [[0, 6], [0, 9]],
        seedClicks: [0, 1, 5, 6, 8, 10],
        par: 6,
        strictPar: true,
      },
    },
  },

  {
    index: 3,
    id: 4,
    roomTheme: 'fireplace',
    family: 'stockings',
    levels: {
      kids: {
        kind: 'pairsAndPattern',
        pairCards: ['R', 'G', 'G', 'R'],
        abab: {
          row: ['R', 'G', 'R'],
          answer: 'G',
          choices: ['G', 'B'],
        },
      },
      tweens: {
        kind: 'deduction',
        // Unique solution: ['Y', 'R', 'B', 'G']
        items: ['R', 'Y', 'B', 'G'],
        initialOrder: ['G', 'B', 'Y', 'R'],
        clues: [
          { type: 'at', a: 'Y', pos: 1 },
          { type: 'leftOf', a: 'R', b: 'B' },
          { type: 'nextTo', a: 'G', b: 'B' },
          { type: 'notNextTo', a: 'G', b: 'R' },
        ],
        par: 3,
      },
      adults: {
        kind: 'deduction',
        // Unique Zebra solution: ['B', 'R', 'P', 'G', 'Y']
        items: ['R', 'Y', 'B', 'G', 'P'],
        initialOrder: ['Y', 'G', 'R', 'B', 'P'],
        clues: [
          { type: 'edge', a: 'B' },
          { type: 'leftOf', a: 'B', b: 'Y' },
          { type: 'nextTo', a: 'R', b: 'B' },
          { type: 'dist', a: 'R', b: 'G', d: 1 },
          { type: 'notNextTo', a: 'P', b: 'Y' },
          { type: 'leftOf', a: 'P', b: 'G' },
        ],
        par: 4,
        strictPar: true,
      },
    },
  },

  {
    index: 4,
    id: 5,
    roomTheme: 'presents',
    family: 'pack',
    levels: {
      kids: {
        kind: 'match',
        trayTheme: 'sack',
        items: [
          { id: 'circle',   shape: 'circle',   color: '#16a34a', accent: '#fde047', symbol: '🟢' },
          { id: 'square',   shape: 'square',   color: '#dc2626', accent: '#fef08a', symbol: '🎁' },
          { id: 'triangle', shape: 'triangle', color: '#2563eb', accent: '#e0f2fe', symbol: '🌲' },
          { id: 'star',     shape: 'star',     color: '#eab308', accent: '#fff7ed', symbol: '⭐' },
        ],
      },
      tweens: {
        kind: 'poly',
        trayTheme: 'sack',
        cols: 4,
        rows: 5,
        blocked: [],
        rule: 'fragileEdge',
        par: 6,
        pieces: [
          { id: 'crystal', cells: [[0,0],[1,0],[2,0]],       color: '#38bdf8', accent: '#ffffff', symbol: '💎', fragile: true },
          { id: 'tall',    cells: [[0,0],[0,1],[0,2],[0,3]], color: '#dc2626', accent: '#fde047', symbol: '⭐' },
          { id: 'corner',  cells: [[1,0],[0,1],[1,1]],       color: '#eab308', accent: '#fff7ed', symbol: '☀️' },
          { id: 'zig',     cells: [[0,0],[0,1],[1,1],[1,2]], color: '#16a34a', accent: '#fef08a', symbol: '🌲' },
          { id: 'boot',    cells: [[0,0],[0,1],[1,1]],       color: '#db2777', accent: '#fce7f3', symbol: '❤️' },
          { id: 'bar',     cells: [[0,0],[0,1],[0,2]],       color: '#9333ea', accent: '#f3e8ff', symbol: '❄️' },
        ],
      },
      adults: {
        kind: 'poly',
        trayTheme: 'sack',
        cols: 5,
        rows: 5,
        blocked: [],
        rule: 'noAdjacentBells',
        par: 7,
        strictPar: true,
        // Verified 5x5 packing with 3 non-adjacent bell boxes (B1, B2, B3) + W5, L3, T4, L4!
        pieces: [
          { id: 'B1', cells: [[0,0],[1,0],[0,1]],                 color: '#eab308', accent: '#fef9c3', symbol: '🔔', bell: true },
          { id: 'B2', cells: [[0,0],[1,0],[1,1]],                 color: '#f59e0b', accent: '#fef3c7', symbol: '🔔', bell: true },
          { id: 'B3', cells: [[1,0],[0,1],[1,1]],                 color: '#d97706', accent: '#fde68a', symbol: '🔔', bell: true },
          { id: 'N1', cells: [[0,0],[0,1],[1,1],[1,2],[2,2]],     color: '#dc2626', accent: '#fde047', symbol: '⭐' },
          { id: 'N2', cells: [[1,0],[0,1],[1,1]],                 color: '#16a34a', accent: '#fef08a', symbol: '🌲' },
          { id: 'N3', cells: [[1,0],[0,1],[1,1],[2,1]],           color: '#2563eb', accent: '#e0f2fe', symbol: '❄️' },
          { id: 'N4', cells: [[0,0],[0,1],[1,1],[2,1]],           color: '#db2777', accent: '#fce7f3', symbol: '❤️' },
        ],
      },
    },
  },

  {
    index: 5,
    id: 6,
    roomTheme: 'banquet',
    family: 'slide',
    levels: {
      kids: {
        kind: 'sizeOrder',
        sequence: [
          { id: 'cupcake', size: 'small',  scale: 0.65, pos: [-1.40,  0.10] },
          { id: 'pudding', size: 'medium', scale: 0.95, pos: [ 1.35,  0.30] },
          { id: 'roast',   size: 'big',    scale: 1.32, pos: [ 0.00,  0.95] },
        ],
        starPos: [0.00, -0.82],
      },
      tweens: {
        kind: 'iceSlide',
        theme: 'banquet',
        coop: true,
        cols: 6,
        rows: 6,
        grinch: [0, 5],
        max: [5, 5],
        exit: [3, 3],
        walls: [[5, 2], [2, 2], [1, 0], [0, 2], [4, 5]],
        targets: [[1, 2]],
        creaky: [],
        rugs: [],
        par: 9,
      },
      adults: {
        kind: 'iceSlide',
        theme: 'banquet',
        coop: true,
        cols: 7,
        rows: 7,
        grinch: [0, 6],
        max: [6, 6],
        exit: [3, 3],
        walls: [[2, 1], [2, 2], [6, 4], [1, 5], [2, 6], [5, 1], [4, 5]],
        rugs: [[0, 1], [2, 3]],
        targets: [[5, 0], [4, 1], [3, 2]],
        creaky: [],
        par: 11,
        strictPar: true,
      },
    },
  },
];

export function getChapter(index) {
  return CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, index))];
}

export function createPuzzle(chapterIndex, mode) {
  const chapter = getChapter(chapterIndex);
  const def = chapter.levels[mode] || chapter.levels.kids;
  switch (chapter.family) {
    case 'pack':      return createPackPuzzle(def);
    case 'slide':     return createSlidePuzzle(def);
    case 'lights':    return createLightsPuzzle(def);
    case 'stockings': return createStockingsPuzzle(def);
    default:          throw new Error(`Unknown puzzle family: ${chapter.family}`);
  }
}
