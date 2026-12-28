// Interactive 3D tabletop puzzle stage for all 4 puzzle families (18 levels).
// Builds tactile glossy 3D meshes, generous preschool touch hitboxes (1.35x),
// smooth spring transitions, non-punitive wobble animations, and pulsing golden hints.

import * as THREE from 'three';
import { createCookieProp, createStarMesh } from './characters.js';
import { makeBadgeTexture, makeGiftTexture, makeStockingTexture } from './textures.js';
import { rotateCells, rotatedWeightCell, pieceBounds } from '../puzzles/pack.js';
import { STOCKING_META } from '../puzzles/stockings.js';

const BULB_HEX = {
  red:   0xef4444,
  gold:  0xfacc15,
  blue:  0x38bdf8,
  green: 0x22c55e,
  pink:  0xec4899,
};

function clearGroup(group) {
  while (group.children.length) {
    const child = group.children[0];
    group.remove(child);
  }
}

/** Builds a distinct, chunky 3D toy mesh for preschool shape/silhouette matching. */
function makeKidsToyMesh(item) {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshPhysicalMaterial({
    color: item.color,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });
  const accMat = new THREE.MeshPhysicalMaterial({
    color: item.accent || '#ffffff',
    roughness: 0.45,
    clearcoat: 0.4,
  });

  if (item.shape === 'hat') {
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 10, 20), accMat);
    brim.rotation.x = Math.PI / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.68, 16), mainMat);
    cone.position.y = 0.34;
    cone.rotation.z = -0.18;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accMat);
    pom.position.set(0.12, 0.68, 0);
    g.add(brim, cone, pom);
  } else if (item.shape === 'lantern') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 12), accMat);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12),
      new THREE.MeshPhysicalMaterial({
        color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.75, roughness: 0.15, clearcoat: 0.9,
      })
    );
    glass.position.y = 0.28;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 12), mainMat);
    cap.position.y = 0.58;
    g.add(base, glass, cap);
  } else if (item.shape === 'antler') {
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.48, 6, 8), mainMat);
    stem.position.y = 0.26;
    const b1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.26, 6, 8), mainMat);
    b1.position.set(-0.18, 0.36, 0);
    b1.rotation.z = 0.78;
    const b2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 6, 8), mainMat);
    b2.position.set(0.17, 0.46, 0);
    b2.rotation.z = -0.72;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 14), accMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.y = 0.08;
    g.add(stem, b1, b2, bow);
  } else if (item.shape === 'circle') {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), mainMat);
    orb.position.y = 0.36;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 12), accMat);
    cap.position.y = 0.72;
    g.add(orb, cap);
  } else if (item.shape === 'square') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 0.62), mainMat);
    box.position.y = 0.31;
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 0.14), accMat);
    rib1.position.y = 0.31;
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.65), accMat);
    rib2.position.y = 0.31;
    g.add(box, rib1, rib2);
  } else if (item.shape === 'triangle') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.76, 3), mainMat);
    cone.position.y = 0.38;
    cone.rotation.y = Math.PI / 6;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 14), accMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.32;
    g.add(cone, band);
  } else {
    const star = createStarMesh(0.42, item.color || 0xffd54f);
    star.position.y = 0.42;
    g.add(star);
  }
  return g;
}

/** Builds a plump 3D knitted Christmas stocking with cuff & patterned texture. */
function makeStockingMesh(code) {
  const meta = STOCKING_META[code] || STOCKING_META.R;
  const g = new THREE.Group();
  const tex = makeStockingTexture(meta);
  const knitMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.82,
    sheen: 0.85,
    sheenColor: new THREE.Color(meta.accent),
  });
  const cuffMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8eb,
    roughness: 0.92,
    sheen: 0.75,
  });

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.22, 16), cuffMat);
  cuff.position.y = 0.42;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.66, 16), knitMat);
  leg.position.y = 0.02;
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.26, 8, 12), knitMat);
  foot.rotation.z = Math.PI / 2;
  foot.position.set(0.16, -0.28, 0.02);

  // Front crisp emblem disc so the symbol is always 100% readable head-on!
  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeBadgeTexture(meta.symbol, { bg: meta.color, border: '#fde047' }),
      transparent: true,
    })
  );
  badgeSprite.position.set(0, 0.06, 0.28);
  badgeSprite.scale.set(0.38, 0.38, 1);

  g.add(cuff, leg, foot, badgeSprite);
  return g;
}

/** Builds a miniature 3D board token for Grinch or Max on the waxed floor. */
function makeActorToken(who) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: who === 'grinch' ? 0x15803d : 0x92400e,
    roughness: 0.38,
    metalness: 0.25,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.35, 0.12, 18), baseMat);
  base.position.y = 0.06;
  g.add(base);

  if (who === 'grinch') {
    const fur = new THREE.MeshPhysicalMaterial({ color: 0x74de1f, roughness: 0.72, sheen: 0.9, sheenColor: new THREE.Color(0xd9ff66) });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), fur);
    head.scale.set(1.0, 1.15, 0.95);
    head.position.y = 0.36;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }));
    hat.position.set(0.03, 0.64, 0);
    hat.rotation.z = -0.22;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
    brim.rotation.x = Math.PI / 2;
    brim.position.y = 0.52;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff566 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), eyeMat);
    const e2 = e1.clone();
    e1.position.set(-0.08, 0.39, 0.2);
    e2.position.set(0.08, 0.39, 0.2);
    g.add(head, hat, brim, e1, e2);
  } else {
    const coat = new THREE.MeshPhysicalMaterial({ color: 0xb9763b, roughness: 0.78, sheen: 0.75 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), coat);
    head.position.y = 0.34;
    const earMat = new THREE.MeshStandardMaterial({ color: 0x7c471f, roughness: 0.85 });
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 8), earMat);
      ear.position.set(s * 0.2, 0.28, 0);
      ear.rotation.z = s * 0.22;
      g.add(ear);
    }
    const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0x5c3a1e }));
    antler.position.y = 0.62;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    nose.position.set(0, 0.31, 0.22);
    g.add(head, antler, nose);
  }

  // Active selection glowing ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.45, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.name = 'activeRing';
  g.add(ring);

  return g;
}

/** Builds a delicious 3D banquet dish (Cupcake, Pudding, or Who-Roast). */
function makeDishMesh(id) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.34, 0.07, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xfefce8, roughness: 0.2, clearcoat: 0.85 })
  );
  plate.position.y = 0.04;
  g.add(plate);

  if (id === 'cupcake') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 }));
    cup.position.y = 0.18;
    const frost = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xfff1f2, roughness: 0.25, clearcoat: 0.7 }));
    frost.position.y = 0.32;
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.15, clearcoat: 1 }));
    cherry.position.y = 0.54;
    g.add(cup, frost, cherry);
  } else if (id === 'pudding') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.5 }));
    dome.position.y = 0.07;
    const glaze = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.38), new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, roughness: 0.18, clearcoat: 0.9 }));
    glaze.position.y = 0.13;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    berry.position.y = 0.42;
    g.add(dome, glaze, berry);
  } else {
    const roast = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xb45309, roughness: 0.35, clearcoat: 0.6 }));
    roast.scale.set(1.25, 0.78, 0.92);
    roast.position.y = 0.28;
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xfffbeb }));
    bone.rotation.z = Math.PI / 2;
    bone.position.set(0.45, 0.3, 0);
    g.add(roast, bone);
  }
  return g;
}

export function createBoard3D(textures, room) {
  const root = new THREE.Group();
  root.position.set(0, 0.06, 1.35);

  let interactables = [];
  let animations = [];
  let wobbles = new Map();
  let hintHalo = null;
  let activePuzzle = null;
  let activeMode = 'kids';
  let layoutRefs = {};
  let clock = 0;

  function makeHintHalo() {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.bokeh,
        color: 0xffdf4d,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sprite.scale.set(1.45, 1.45, 1);
    sprite.visible = false;
    root.add(sprite);
    return sprite;
  }

  function addHitbox(parent, size, meta, inflate = 1) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size[0] * inflate, size[1] * inflate, size[2] * inflate),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    box.userData = meta;
    parent.add(box);
    interactables.push(box);
    return box;
  }

  function wobble(obj) {
    if (!obj) return;
    wobbles.set(obj, { t: 0.42, baseX: obj.position.x });
  }

  function showHintAt(pos) {
    if (!hintHalo) hintHalo = makeHintHalo();
    if (!pos) {
      hintHalo.visible = false;
      return;
    }
    hintHalo.position.set(pos.x, pos.y + 0.35, pos.z);
    hintHalo.visible = true;
  }

  // =========================================================================
  // MOUNT PUZZLE SCENE
  // =========================================================================

  function mount(puzzle, mode) {
    clearGroup(root);
    interactables = [];
    animations = [];
    wobbles.clear();
    layoutRefs = {};
    activePuzzle = puzzle;
    activeMode = mode;
    hintHalo = makeHintHalo();

    if (!puzzle) return;
    const { family, kind } = puzzle.state;

    if (family === 'pack' && kind === 'match') buildPackMatch(puzzle);
    else if (family === 'pack' && kind === 'poly') buildPackPoly(puzzle);
    else if (family === 'slide' && kind === 'tapCount') buildTapCount(puzzle);
    else if (family === 'slide' && kind === 'sizeOrder') buildSizeOrder(puzzle);
    else if (family === 'slide' && kind === 'iceSlide') buildIceSlide(puzzle);
    else if (family === 'lights') buildLightsTree(puzzle);
    else if (family === 'stockings') buildStockingsMantel(puzzle);
  }

  // ------------------------------------------------ 1A. Kids Shape/Silhouette Match
  function buildPackMatch(puzzle) {
    const items = puzzle.state.def.items;
    const isSled = puzzle.state.def.trayTheme === 'sled';
    const trayW = items.length === 3 ? 3.45 : 3.85;

    // Warm carved wooden sleigh or festive velvet sack tray
    const trayMat = new THREE.MeshPhysicalMaterial({
      map: isSled ? textures.woodWarm : null,
      color: isSled ? 0xc27b3a : 0xb91c1c,
      roughness: isSled ? 0.45 : 0.75,
      sheen: isSled ? 0.1 : 0.9,
      sheenColor: new THREE.Color(0xff9999),
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.28 });

    const trayBase = new THREE.Mesh(new THREE.BoxGeometry(trayW, 0.26, 1.75), trayMat);
    trayBase.position.set(0, 0.13, -0.58);
    const trayRim = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.18, 0.14, 1.92), brassMat);
    trayRim.position.set(0, 0.08, -0.58);
    root.add(trayRim, trayBase);

    const spacing = trayW / items.length;
    const startX = -((items.length - 1) * spacing) / 2;
    const slotMap = new Map();
    const pieceMap = new Map();

    // Shuffle loose piece order visually so children actively match (deterministic!)
    const looseOrder = items.map((_, i) => items[(i + 1) % items.length]);

    items.forEach((item, idx) => {
      const sx = startX + idx * spacing;
      const slotGroup = new THREE.Group();
      slotGroup.position.set(sx, 0.27, -0.58);

      // Glowing silhouette pedestal + floating symbol ring
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.54, 0.08, 20),
        new THREE.MeshStandardMaterial({
          color: item.color,
          emissive: item.color,
          emissiveIntensity: 0.42,
          roughness: 0.4,
        })
      );
      const ghost = makeKidsToyMesh(item);
      ghost.scale.setScalar(0.78);
      ghost.position.y = 0.06;
      ghost.traverse((o) => {
        if (o.isMesh) {
          o.material = new THREE.MeshBasicMaterial({
            color: item.color,
            transparent: true,
            opacity: 0.34,
          });
        }
      });
      const sym = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeBadgeTexture(item.symbol, { bg: '#261408', border: item.color }),
          transparent: true,
        })
      );
      sym.position.set(0, 0.14, 0.55);
      sym.scale.set(0.45, 0.45, 1);

      slotGroup.add(well, ghost, sym);
      addHitbox(slotGroup, [1.05, 1.0, 1.15], { kind: 'matchSlot', id: item.id }, 1.35);
      root.add(slotGroup);
      slotMap.set(item.id, { group: slotGroup, ghost, well, pos: slotGroup.position.clone() });
    });

    looseOrder.forEach((item, idx) => {
      const px = startX + idx * spacing;
      const pieceGroup = new THREE.Group();
      pieceGroup.position.set(px, 0.04, 1.12);
      const toy = makeKidsToyMesh(item);
      toy.scale.setScalar(1.06);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.48, 0.58, 24),
        new THREE.MeshBasicMaterial({ color: 0xffdf4d, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      pieceGroup.add(toy, ring);
      addHitbox(pieceGroup, [1.05, 1.1, 1.05], { kind: 'matchPiece', id: item.id }, 1.35);
      root.add(pieceGroup);
      pieceMap.set(item.id, {
        group: pieceGroup,
        ring,
        home: pieceGroup.position.clone(),
        target: pieceGroup.position.clone(),
      });
    });

    layoutRefs = { slotMap, pieceMap };
    syncVisuals();
  }

  // ------------------------------------------------ 1B. Strategic Polyomino Packing
  function buildPackPoly(puzzle) {
    const def = puzzle.state.def;
    const cellSize = def.cols >= 5 ? 0.58 : 0.65;
    const boardW = def.cols * cellSize;
    const boardH = def.rows * cellSize;
    const originX = -boardW / 2 + cellSize / 2;
    const originZ = -boardH / 2 + cellSize / 2 - 1.05;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.32, 0.22, boardH + 0.32),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.62, roughness: 0.3 })
    );
    frame.position.set(0, 0.06, -1.05);
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.08, 0.24, boardH + 0.08),
      new THREE.MeshStandardMaterial({ map: textures.woodDark, roughness: 0.52 })
    );
    backing.position.set(0, 0.08, -1.05);
    root.add(frame, backing);

    const cellPos = (c, r) => new THREE.Vector3(originX + c * cellSize, 0.22, originZ + r * cellSize);
    const blockedSet = new Set((def.blocked || []).map(([c, r]) => `${c},${r}`));

    // Grid tiles + fixed bolts + fragile edge glow + balance center divider
    for (let r = 0; r < def.rows; r++) {
      for (let c = 0; c < def.cols; c++) {
        const p = cellPos(c, r);
        const isEdge = c === 0 || c === def.cols - 1 || r === 0 || r === def.rows - 1;
        const isBlocked = blockedSet.has(`${c},${r}`);
        const tileColor = isBlocked
          ? 0x4b5563
          : def.rule === 'fragileEdge' && isEdge
            ? 0x1e40af
            : (c + r) % 2 === 0 ? 0x8b5a2b : 0x7a4b21;

        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(cellSize * 0.92, 0.08, cellSize * 0.92),
          new THREE.MeshStandardMaterial({
            color: tileColor,
            emissive: def.rule === 'fragileEdge' && isEdge ? 0x38bdf8 : 0x000000,
            emissiveIntensity: def.rule === 'fragileEdge' && isEdge ? 0.28 : 0,
            roughness: 0.45,
          })
        );
        tile.position.set(p.x, 0.19, p.z);
        root.add(tile);

        if (isBlocked) {
          // Brass sleigh bolt obstacle!
          const bolt = new THREE.Mesh(
            new THREE.CylinderGeometry(cellSize * 0.28, cellSize * 0.34, 0.24, 6),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.25 })
          );
          bolt.position.set(p.x, 0.32, p.z);
          root.add(bolt);
        } else {
          const hit = new THREE.Group();
          hit.position.set(p.x, 0.25, p.z);
          addHitbox(hit, [cellSize, 0.35, cellSize], { kind: 'polyCell', col: c, row: r }, 1.0);
          root.add(hit);
        }
      }
    }

    // Balance center-line glowing brass rail for Cap 1 Adults!
    if (def.rule === 'balance') {
      const divider = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.14, boardH + 0.16),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.2 })
      );
      divider.position.set(0, 0.24, -1.05);
      root.add(divider);
    }

    // Dock container & piece 3D groups (each polyomino rebuilt cleanly on rotation)
    const pieceLayer = new THREE.Group();
    root.add(pieceLayer);
    const pieceGroups = new Map();

    // Dock layout tucked neatly directly beneath the board so every piece stays clickable on 390x844 phones!
    const dockCount = def.pieces.length;
    const dockCols = Math.min(4, dockCount);
    const dockStepX = 3.55 / Math.max(1, dockCols);

    def.pieces.forEach((piece, idx) => {
      const rowIdx = Math.floor(idx / dockCols);
      const colIdx = idx % dockCols;
      const inRow = rowIdx === 0 ? Math.min(dockCols, dockCount) : dockCount - dockCols;
      const dockX = (colIdx - (inRow - 1) / 2) * dockStepX;
      const dockZ = boardH / 2 - 1.05 + 0.68 + rowIdx * 0.76;

      const g = new THREE.Group();
      pieceLayer.add(g);
      pieceGroups.set(piece.id, { group: g, piece, dockPos: new THREE.Vector3(dockX, 0.22, dockZ) });
    });

    layoutRefs = { cellSize, cellPos, pieceGroups, boardH };
    rebuildPolyPieces();
  }

  function rebuildPolyPieces() {
    if (!activePuzzle || activePuzzle.state.kind !== 'poly') return;
    const { def, placements, rotations, selected, constraints } = activePuzzle.state;
    const { cellSize, cellPos, pieceGroups } = layoutRefs;
    const conflicts = new Set(constraints.bellConflicts || []);

    // Keep grid cell hitboxes, refresh only polyPiece hitboxes
    interactables = interactables.filter((m) => m.userData.kind !== 'polyPiece');

    for (const piece of def.pieces) {
      const entry = pieceGroups.get(piece.id);
      if (!entry) continue;
      const g = entry.group;
      clearGroup(g);

      const pl = placements[piece.id];
      const rot = pl ? pl.rot : (rotations[piece.id] || 0);
      const cells = rotateCells(piece.cells, rot);
      const { w, h } = pieceBounds(cells);
      const isSelected = selected === piece.id;
      const isConflict = conflicts.has(piece.id);
      const wc = rotatedWeightCell(piece, rot);

      const scale = pl ? 1.0 : 0.44;
      const unit = cellSize * scale;

      for (let i = 0; i < cells.length; i++) {
        const [dc, dr] = cells[i];
        const isWeightTile = wc && wc[0] === dc && wc[1] === dr;
        const badge = isWeightTile
          ? `⚖${piece.weight}`
          : piece.fragile && i === 1 ? '💎'
          : piece.bell && i === 0 ? '🔔'
          : (i === 0 ? piece.symbol : '');

        const tex = makeGiftTexture({ color: piece.color, accent: piece.accent, badge });
        const mat = new THREE.MeshPhysicalMaterial({
          map: tex,
          emissive: isConflict ? 0xff7b00 : isSelected ? 0xfde047 : 0x000000,
          emissiveIntensity: isConflict ? 0.55 : isSelected ? 0.28 : 0,
          roughness: 0.26,
          clearcoat: 0.72,
        });
        const cube = new THREE.Mesh(new THREE.BoxGeometry(unit * 0.9, unit * 0.52, unit * 0.9), mat);
        cube.position.set(
          (dc - (pl ? 0 : (w - 1) / 2)) * unit,
          unit * 0.28 + (isSelected && !pl ? 0.14 : 0),
          (dr - (pl ? 0 : (h - 1) / 2)) * unit
        );
        g.add(cube);

        // Generous clickable hitbox per block
        const hb = new THREE.Group();
        hb.position.copy(cube.position);
        addHitbox(hb, [unit, unit * 0.9, unit], { kind: 'polyPiece', id: piece.id, placed: !!pl }, pl ? 1.0 : 1.55);
        g.add(hb);
      }

      if (pl) {
        const p = cellPos(pl.col, pl.row);
        g.position.set(p.x, 0.24, p.z);
      } else {
        g.position.copy(entry.dockPos);
      }
    }
  }

  // ------------------------------------------------ 2A. Cap 2 Kids: Cookie Count 1-2-3
  function buildTapCount(puzzle) {
    const items = puzzle.state.def.items;
    const cloth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.45, 0.12, 28),
      new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.82, sheen: 0.85, sheenColor: new THREE.Color(0xfef08a) })
    );
    cloth.position.set(0, 0.06, 0.15);
    root.add(cloth);

    const itemMap = new Map();
    for (const item of items) {
      const g = new THREE.Group();
      g.position.set(item.pos[0], 0.35, item.pos[1] + 0.15);

      if (item.isCookie) {
        const cookie = createCookieProp(textures, 0.95);
        cookie.rotation.x = -0.35;
        cookie.position.y = 0.24;
        g.add(cookie);
      } else if (item.kind === 'slipper') {
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.24, 0.45, 8, 12),
          new THREE.MeshPhysicalMaterial({ color: 0x65a30d, roughness: 0.95, sheen: 0.8 })
        );
        body.rotation.z = Math.PI / 2;
        body.rotation.y = 0.4;
        body.position.y = 0.16;
        g.add(body);
      } else {
        const sock = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.2, 0.42, 8, 12),
          new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.9 })
        );
        sock.rotation.z = 1.25;
        sock.position.y = 0.18;
        g.add(sock);
      }

      addHitbox(g, [1.05, 1.05, 1.05], { kind: 'tapItem', id: item.id }, 1.38);
      root.add(g);
      itemMap.set(item.id, { group: g, item });
    }
    layoutRefs = { itemMap };
    syncVisuals();
  }

  // ------------------------------------------------ 2B. Cap 6 Kids: Size Seriation + Star
  function buildSizeOrder(puzzle) {
    const def = puzzle.state.def;
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.1, 2.7),
      new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.78, sheen: 0.85, sheenColor: new THREE.Color(0xfde047) })
    );
    runner.position.set(0, 0.05, 0.1);
    root.add(runner);

    const itemMap = new Map();
    for (const seq of def.sequence) {
      const g = new THREE.Group();
      g.position.set(seq.pos[0], 0.12, seq.pos[1]);
      const dish = makeDishMesh(seq.id);
      dish.scale.setScalar(seq.scale);
      g.add(dish);
      addHitbox(g, [1.05 * seq.scale, 0.95 * seq.scale, 1.05 * seq.scale], { kind: 'tapItem', id: seq.id }, 1.45);
      root.add(g);
      itemMap.set(seq.id, { group: g, seq });
    }

    const starGroup = new THREE.Group();
    starGroup.position.set(def.starPos[0], 0.52, def.starPos[1]);
    const starMesh = createStarMesh(0.68, 0xffdf4d);
    starGroup.add(starMesh);
    addHitbox(starGroup, [1.4, 1.4, 1.4], { kind: 'tapItem', id: 'star' }, 1.35);
    root.add(starGroup);
    itemMap.set('star', { group: starGroup, isStar: true });

    layoutRefs = { itemMap };
    syncVisuals();
  }

  // ------------------------------------------------ 2C. Strategic Waxed-Floor Ice Slider
  function buildIceSlide(puzzle) {
    const def = puzzle.state.def;
    const maxDim = Math.max(def.cols, def.rows);
    const cellSize = maxDim >= 7 ? 0.54 : maxDim === 6 ? 0.62 : 0.72;
    const boardW = def.cols * cellSize;
    const boardH = def.rows * cellSize;
    const originX = -boardW / 2 + cellSize / 2;
    const originZ = -boardH / 2 + cellSize / 2;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.34, 0.2, boardH + 0.34),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.3 })
    );
    frame.position.set(0, 0.06, 0);
    root.add(frame);

    const cellPos = (c, r) => new THREE.Vector3(originX + c * cellSize, 0.18, originZ + r * cellSize);
    const wallSet = new Set((def.walls || []).map(([c, r]) => `${c},${r}`));
    const rugSet = new Set((def.rugs || []).map(([c, r]) => `${c},${r}`));

    // Waxed parquet grid floor + invisible directional tap zones
    for (let r = 0; r < def.rows; r++) {
      for (let c = 0; c < def.cols; c++) {
        const p = cellPos(c, r);
        const isRug = rugSet.has(`${c},${r}`);
        const tileMat = isRug
          ? new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.88, sheen: 0.9, sheenColor: new THREE.Color(0xfde047) })
          : new THREE.MeshPhysicalMaterial({
              color: (c + r) % 2 === 0 ? 0x9a6332 : 0x7f4f24,
              roughness: 0.22,
              clearcoat: 0.68,
            });
        const tile = new THREE.Mesh(new THREE.BoxGeometry(cellSize * 0.93, 0.08, cellSize * 0.93), tileMat);
        tile.position.set(p.x, 0.14, p.z);
        root.add(tile);

        if (isRug) {
          const trim = new THREE.Mesh(
            new THREE.RingGeometry(cellSize * 0.28, cellSize * 0.38, 4),
            new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
          );
          trim.rotation.x = -Math.PI / 2;
          trim.rotation.z = Math.PI / 4;
          trim.position.set(p.x, 0.19, p.z);
          root.add(trim);
        }

        if (wallSet.has(`${c},${r}`)) {
          // Chunky wrapped holiday gift crate obstacle!
          const giftTex = makeGiftTexture({
            color: (c + r) % 2 === 0 ? '#dc2626' : '#15803d',
            accent: '#fde047',
          });
          const crate = new THREE.Mesh(
            new THREE.BoxGeometry(cellSize * 0.82, cellSize * 0.72, cellSize * 0.82),
            new THREE.MeshPhysicalMaterial({ map: giftTex, roughness: 0.3, clearcoat: 0.6 })
          );
          crate.position.set(p.x, 0.18 + cellSize * 0.36, p.z);
          root.add(crate);
        } else {
          const hit = new THREE.Group();
          hit.position.set(p.x, 0.2, p.z);
          addHitbox(hit, [cellSize, 0.3, cellSize], { kind: 'slideCell', col: c, row: r }, 1.0);
          root.add(hit);
        }
      }
    }

    // Creaky one-way floorboards (pop upright when triggered!)
    const creakyMeshes = (def.creaky || []).map(([c, r], idx) => {
      const p = cellPos(c, r);
      const pivot = new THREE.Group();
      pivot.position.set(p.x, 0.18, p.z);
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(cellSize * 0.84, 0.1, cellSize * 0.84),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.32, roughness: 0.5 })
      );
      plank.position.y = 0.05;
      const bellBadge = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: makeBadgeTexture('🪵', { bg: '#78350f', border: '#fde047' }), transparent: true })
      );
      bellBadge.position.set(0, 0.18, 0);
      bellBadge.scale.set(cellSize * 0.55, cellSize * 0.55, 1);
      pivot.add(plank, bellBadge);
      root.add(pivot);
      return { pivot, plank, idx };
    });

    // Collectible cookies or banquet dishes
    const targetMeshes = (def.targets || []).map(([c, r], idx) => {
      const p = cellPos(c, r);
      const g = new THREE.Group();
      g.position.set(p.x, 0.36, p.z);
      if (def.theme === 'banquet') {
        const dishIds = ['cupcake', 'pudding', 'roast'];
        const d = makeDishMesh(dishIds[idx % dishIds.length]);
        d.scale.setScalar(cellSize * 1.15);
        g.add(d);
      } else {
        const cookie = createCookieProp(textures, cellSize * 0.92);
        cookie.position.y = 0.18;
        g.add(cookie);
      }
      root.add(g);
      return { group: g, idx };
    });

    // Golden Chimney / Star Exit goal!
    const ep = cellPos(def.exit[0], def.exit[1]);
    const exitGroup = new THREE.Group();
    exitGroup.position.set(ep.x, 0.22, ep.z);
    const exitPad = new THREE.Mesh(
      new THREE.CylinderGeometry(cellSize * 0.42, cellSize * 0.46, 0.12, 18),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.22 })
    );
    const exitStar = createStarMesh(cellSize * 0.42, 0xffdf4d);
    exitStar.position.y = 0.45;
    exitGroup.add(exitPad, exitStar);
    root.add(exitGroup);

    // Sliding miniature Grinch & Max tokens
    const grinchToken = makeActorToken('grinch');
    grinchToken.scale.setScalar(cellSize * 1.35);
    addHitbox(grinchToken, [0.9, 1.0, 0.9], { kind: 'selectActor', actor: 'grinch' }, 1.2);
    root.add(grinchToken);

    let maxToken = null;
    if (def.max) {
      maxToken = makeActorToken('max');
      maxToken.scale.setScalar(cellSize * 1.35);
      addHitbox(maxToken, [0.9, 1.0, 0.9], { kind: 'selectActor', actor: 'max' }, 1.2);
      root.add(maxToken);
    }

    const gp = cellPos(def.grinch[0], def.grinch[1]);
    grinchToken.position.copy(gp);
    if (maxToken) maxToken.position.copy(cellPos(def.max[0], def.max[1]));

    layoutRefs = { cellPos, creakyMeshes, targetMeshes, exitGroup, exitStar, grinchToken, maxToken, cellSize };
    syncVisuals();
  }

  // ------------------------------------------------ 3. Cap 3: 3D Tree of Lights
  function buildLightsTree(puzzle) {
    const def = puzzle.state.def;
    const treeGroup = new THREE.Group();
    treeGroup.position.set(0, 1.45, -0.35);
    root.add(treeGroup);

    // Lush sculpted 3D evergreen cone layers angled neatly toward camera
    const pineMat = new THREE.MeshPhysicalMaterial({ color: 0x166534, roughness: 0.82, sheen: 0.65, sheenColor: new THREE.Color(0x4ade80) });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.85, 10), new THREE.MeshStandardMaterial({ color: 0x6b3e1b, roughness: 0.85 }));
    trunk.position.set(0, -1.5, -0.3);
    treeGroup.add(trunk);

    const layers = [
      { r: 1.95, h: 1.65, y: -0.68 },
      { r: 1.52, h: 1.5,  y:  0.18 },
      { r: 1.02, h: 1.35, y:  0.98 },
    ];
    for (const l of layers) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 16), pineMat);
      c.position.set(0, l.y, -0.95);
      treeGroup.add(c);
    }
    const topStar = createStarMesh(0.36, 0xffdf4d);
    topStar.position.set(0, 1.88, -0.45);
    treeGroup.add(topStar);

    // Visible glowing golden wire tubes linking connected bulbs!
    const masterSet = new Set((def.masterEdges || []).map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
    const wireMeshes = [];
    for (const [u, v] of def.edges || []) {
      const a = def.bulbs[u];
      const b = def.bulbs[v];
      const isMaster = masterSet.has(`${Math.min(u, v)}-${Math.max(u, v)}`);
      const p1 = new THREE.Vector3(a.x, a.y, 0.48);
      const p2 = new THREE.Vector3(b.x, b.y, 0.48);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      if (isMaster) mid.z += 0.34;
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, isMaster ? 0.048 : 0.026, 8, false),
        new THREE.MeshStandardMaterial({
          color: isMaster ? 0xfef08a : 0xd97706,
          emissive: isMaster ? 0xf59e0b : 0x78350f,
          emissiveIntensity: isMaster ? 0.8 : 0.3,
          metalness: 0.72,
          roughness: 0.25,
        })
      );
      treeGroup.add(tube);
      wireMeshes.push({ tube, u, v, isMaster });
    }

    // Glossy 3D Christmas Light Bulbs + colorblind-safe symbol sprites + bokeh halos
    const isKids = def.kind === 'colorSort';
    const bulbRadius = isKids ? 0.29 : (def.bulbs.length > 8 ? 0.22 : 0.26);
    const bulbEntries = def.bulbs.map((b, idx) => {
      const g = new THREE.Group();
      g.position.set(b.x, b.y, 0.56);

      const hex = BULB_HEX[b.color] || 0xfacc15;
      const mat = new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.0,
        roughness: 0.14,
        clearcoat: 1.0,
      });
      const glass = new THREE.Mesh(new THREE.SphereGeometry(bulbRadius, 16, 14), mat);
      const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(bulbRadius * 0.42, bulbRadius * 0.48, 0.14, 10),
        new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.3 })
      );
      socket.position.y = bulbRadius * 0.95;

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.bokeh,
          color: hex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.setScalar(bulbRadius * 4.4);
      halo.position.z = 0.08;

      const sym = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeBadgeTexture(b.symbol, { bg: '#141414', border: '#fde047' }),
          transparent: true,
        })
      );
      sym.scale.setScalar(bulbRadius * 1.45);
      sym.position.set(0, 0, bulbRadius + 0.1);

      g.add(socket, glass, halo, sym);
      addHitbox(g, [bulbRadius * 2.4, bulbRadius * 2.4, bulbRadius * 2.4], { kind: 'bulb', index: idx }, isKids ? 1.45 : 1.25);
      treeGroup.add(g);
      return { group: g, glass, mat, halo, sym, hex, b };
    });

    layoutRefs = { treeGroup, bulbEntries, wireMeshes };
    syncVisuals();
  }

  // ------------------------------------------------ 4. Cap 4: 3D Fireplace Stockings
  function buildStockingsMantel(puzzle) {
    const mantelGroup = new THREE.Group();
    mantelGroup.position.set(0, 0.85, -0.1);
    root.add(mantelGroup);

    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 0.34, 0.72),
      new THREE.MeshStandardMaterial({ map: textures.woodDark, roughness: 0.5 })
    );
    beam.position.set(0, 0.72, -0.15);
    mantelGroup.add(beam);

    const brickBg = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 2.0, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x5c241b, roughness: 0.88 })
    );
    brickBg.position.set(0, -0.45, -0.48);
    mantelGroup.add(brickBg);

    const slotLayer = new THREE.Group();
    mantelGroup.add(slotLayer);
    layoutRefs = { mantelGroup, slotLayer };
    rebuildStockings();
  }

  function rebuildStockings() {
    if (!activePuzzle || activePuzzle.state.family !== 'stockings') return;
    const { slotLayer } = layoutRefs;
    clearGroup(slotLayer);
    interactables = [];

    const st = activePuzzle.state;
    const hookMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.25 });

    if (st.kind === 'pairsAndPattern') {
      if (st.stage === 'pairs') {
        const cards = st.def.pairCards;
        const step = 4.1 / cards.length;
        const startX = -((cards.length - 1) * step) / 2;
        cards.forEach((code, idx) => {
          if (st.matched.has(idx)) return;
          const x = startX + idx * step;
          const g = makeStockingMesh(code);
          const isSel = st.selectedIdx === idx;
          g.position.set(x, isSel ? 0.14 : -0.02, isSel ? 0.32 : 0.05);
          g.scale.setScalar(isSel ? 1.15 : 1.0);
          addHitbox(g, [0.9, 1.25, 0.8], { kind: 'stockingSlot', index: idx }, 1.4);
          slotLayer.add(g);
        });
      } else {
        // Stage 2: ABAB sequence row across top mantel + 2 giant choice stockings below!
        const row = st.def.abab.row;
        const step = 1.02;
        const startX = -1.53;
        row.forEach((code, idx) => {
          const g = makeStockingMesh(code);
          g.position.set(startX + idx * step, 0.08, 0.06);
          g.scale.setScalar(0.82);
          slotLayer.add(g);
        });
        // Glowing "?" target hook on hook #4
        const qBadge = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: makeBadgeTexture('?', { bg: '#7c2d12', border: '#fde047' }), transparent: true })
        );
        qBadge.position.set(startX + 3 * step, 0.12, 0.16);
        qBadge.scale.set(0.74, 0.74, 1);
        slotLayer.add(qBadge);

        // Two giant choice stockings below!
        st.def.abab.choices.forEach((code, cIdx) => {
          const g = makeStockingMesh(code);
          g.position.set(cIdx === 0 ? -1.05 : 1.05, -0.95, 0.65);
          g.scale.setScalar(1.08);
          addHitbox(g, [1.0, 1.25, 0.9], { kind: 'stockingSlot', index: cIdx }, 1.45);
          slotLayer.add(g);
        });
      }
      return;
    }

    // Strategic Deduction / Zebra Mantel (4 or 5 numbered hooks fitted cleanly inside 390px phones!)
    const n = st.order.length;
    const step = n === 5 ? 0.74 : 0.92;
    const startX = -((n - 1) * step) / 2;

    st.order.forEach((code, idx) => {
      const x = startX + idx * step;
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 12), hookMat);
      hook.position.set(x, 0.56, 0.16);
      slotLayer.add(hook);

      const numBadge = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: makeBadgeTexture(`#${idx + 1}`, { bg: '#1e293b', border: '#fde047' }), transparent: true })
      );
      numBadge.position.set(x, 0.92, 0.24);
      numBadge.scale.set(0.38, 0.38, 1);
      slotLayer.add(numBadge);

      const g = makeStockingMesh(code);
      const isSel = st.selectedHook === idx;
      g.position.set(x, isSel ? 0.18 : 0.02, isSel ? 0.34 : 0.14);
      g.scale.setScalar(n === 5 ? (isSel ? 0.8 : 0.7) : (isSel ? 0.92 : 0.82));
      g.userData.hookIndex = idx;
      addHitbox(g, [0.75, 1.25, 0.7], { kind: 'stockingHook', index: idx }, 1.15);
      slotLayer.add(g);
    });
  }

  // =========================================================================
  // SYNC VISUALS WITH PUZZLE STATE
  // =========================================================================

  function syncVisuals() {
    if (!activePuzzle) return;
    const st = activePuzzle.state;

    if (st.family === 'pack' && st.kind === 'match') {
      const { slotMap, pieceMap } = layoutRefs;
      for (const [id, entry] of pieceMap.entries()) {
        const placed = st.placed.has(id);
        const sel = st.selected === id;
        const slot = slotMap.get(id);
        if (placed && slot) {
          entry.target.set(slot.pos.x, slot.pos.y + 0.08, slot.pos.z);
          slot.ghost.visible = false;
        } else {
          entry.target.copy(entry.home);
          if (sel) entry.target.y += 0.32;
          if (slot) slot.ghost.visible = true;
        }
        entry.ring.material.opacity = sel ? 0.95 : 0.0;
      }
    } else if (st.family === 'pack' && st.kind === 'poly') {
      rebuildPolyPieces();
    } else if (st.family === 'slide' && (st.kind === 'tapCount' || st.kind === 'sizeOrder')) {
      for (const [id, entry] of layoutRefs.itemMap.entries()) {
        const collected = st.collected.has(id);
        entry.group.visible = !collected;
        if (entry.isStar) {
          const unlocked = st.starUnlocked;
          entry.group.scale.setScalar(unlocked ? 1.18 : 0.72);
        }
      }
    } else if (st.family === 'slide' && st.kind === 'iceSlide') {
      const { cellPos, creakyMeshes, targetMeshes, exitStar, grinchToken, maxToken } = layoutRefs;
      const gp = cellPos(st.snap.grinch[0], st.snap.grinch[1]);
      grinchToken.userData.targetPos = gp;
      if (maxToken && st.snap.max) {
        maxToken.userData.targetPos = cellPos(st.snap.max[0], st.snap.max[1]);
      }
      const gRing = grinchToken.getObjectByName('activeRing');
      if (gRing) gRing.visible = st.activeActor === 'grinch';
      if (maxToken) {
        const mRing = maxToken.getObjectByName('activeRing');
        if (mRing) mRing.visible = st.activeActor === 'max';
      }
      for (const tm of targetMeshes) {
        tm.group.visible = (st.snap.targetMask & (1 << tm.idx)) === 0;
      }
      for (const cm of creakyMeshes) {
        const popped = (st.snap.creakyMask & (1 << cm.idx)) !== 0;
        cm.pivot.userData.popped = popped;
      }
      const unlocked = st.snap.targetMask === st.parsed.fullTargetMask;
      exitStar.scale.setScalar(unlocked ? 1.15 : 0.72);
    } else if (st.family === 'lights') {
      const { bulbEntries } = layoutRefs;
      if (st.kind === 'colorSort') {
        const targetColor = activePuzzle.currentColor();
        if (targetColor && BULB_HEX[targetColor]) room.setSackColor(BULB_HEX[targetColor]);
        bulbEntries.forEach((be, idx) => {
          const off = st.off.has(idx);
          be.mat.emissiveIntensity = off ? 0.04 : 1.15;
          be.mat.color.setHex(off ? 0x334155 : be.hex);
          be.halo.visible = !off;
          be.sym.visible = !off;
        });
      } else {
        bulbEntries.forEach((be, idx) => {
          const lit = activePuzzle.isLit(idx);
          be.mat.emissiveIntensity = lit ? 1.2 : 0.06;
          be.mat.color.setHex(lit ? be.hex : 0x2a3342);
          be.halo.visible = lit;
        });
      }
    } else if (st.family === 'stockings') {
      rebuildStockings();
    }
  }

  function highlightHint(hint) {
    if (!hint || !activePuzzle) {
      showHintAt(null);
      return;
    }
    const st = activePuzzle.state;
    if (st.family === 'pack' && st.kind === 'match') {
      const target = st.selected === hint.pieceId
        ? layoutRefs.slotMap.get(hint.slotId)?.group
        : layoutRefs.pieceMap.get(hint.pieceId)?.group;
      if (target) showHintAt(target.position);
    } else if (st.family === 'pack' && st.kind === 'poly') {
      const pos = layoutRefs.cellPos(hint.col, hint.row);
      showHintAt(pos);
    } else if (st.family === 'slide' && (st.kind === 'tapCount' || st.kind === 'sizeOrder')) {
      const entry = layoutRefs.itemMap.get(hint.itemId);
      if (entry) showHintAt(entry.group.position);
    } else if (st.family === 'slide' && st.kind === 'iceSlide') {
      const actor = hint.actor === 'max' ? st.snap.max : st.snap.grinch;
      const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const d = dirs[hint.dir] || [0, 0];
      const pos = layoutRefs.cellPos(
        Math.max(0, Math.min(st.def.cols - 1, actor[0] + d[0])),
        Math.max(0, Math.min(st.def.rows - 1, actor[1] + d[1]))
      );
      showHintAt(pos);
    } else if (st.family === 'lights') {
      const be = layoutRefs.bulbEntries[hint.bulbIndex];
      if (be) {
        const world = be.group.position.clone().add(layoutRefs.treeGroup.position);
        showHintAt(world);
      }
    } else if (st.family === 'stockings') {
      const targetIdx = hint.hooks ? hint.hooks[0] : (hint.indices ? hint.indices[0] : hint.choiceIndex);
      const hit = interactables.find((m) => m.userData.index === targetIdx);
      if (hit && hit.parent) {
        const p = hit.parent.position.clone().add(layoutRefs.mantelGroup.position);
        showHintAt(p);
      }
    }
  }

  function triggerBurstOnObject(obj, color = null) {
    if (!obj) return;
    const wp = new THREE.Vector3();
    obj.getWorldPosition(wp);
    room.burst(wp.x, wp.y + 0.3, wp.z, { count: 24, color });
  }

  // =========================================================================
  // PER-FRAME 60 FPS ANIMATIONS
  // =========================================================================

  function update(dt) {
    clock += dt;

    // Wobble feedback (non-punitive elastic jiggle)
    for (const [obj, w] of wobbles.entries()) {
      w.t -= dt;
      if (w.t <= 0) {
        obj.position.x = w.baseX;
        wobbles.delete(obj);
      } else {
        obj.position.x = w.baseX + Math.sin(w.t * 48) * 0.12 * (w.t / 0.42);
      }
    }

    // Pulsing golden hint halo
    if (hintHalo && hintHalo.visible) {
      const s = 1.3 + Math.sin(clock * 6.5) * 0.28;
      hintHalo.scale.set(s, s, 1);
    }

    if (!activePuzzle) return;
    const st = activePuzzle.state;

    if (st.family === 'pack' && st.kind === 'match' && layoutRefs.pieceMap) {
      for (const entry of layoutRefs.pieceMap.values()) {
        entry.group.position.lerp(entry.target, Math.min(1, dt * 11));
        entry.group.rotation.y = Math.sin(clock * 1.8) * 0.12;
      }
    } else if (st.family === 'slide' && (st.kind === 'tapCount' || st.kind === 'sizeOrder') && layoutRefs.itemMap) {
      let i = 0;
      for (const entry of layoutRefs.itemMap.values()) {
        i++;
        if (entry.isStar) {
          entry.group.rotation.y = clock * 1.5;
          entry.group.position.y = 0.52 + Math.sin(clock * 3.2) * 0.08;
        } else {
          entry.group.rotation.y = Math.sin(clock * 1.6 + i) * 0.22;
        }
      }
    } else if (st.family === 'slide' && st.kind === 'iceSlide' && layoutRefs.grinchToken) {
      const lerpSpeed = Math.min(1, dt * 14);
      if (layoutRefs.grinchToken.userData.targetPos) {
        layoutRefs.grinchToken.position.lerp(layoutRefs.grinchToken.userData.targetPos, lerpSpeed);
      }
      if (layoutRefs.maxToken && layoutRefs.maxToken.userData.targetPos) {
        layoutRefs.maxToken.position.lerp(layoutRefs.maxToken.userData.targetPos, lerpSpeed);
      }
      for (const tm of layoutRefs.targetMeshes) {
        tm.group.rotation.y = clock * 1.7 + tm.idx;
      }
      layoutRefs.exitStar.rotation.y = clock * 1.8;
      for (const cm of layoutRefs.creakyMeshes) {
        const targetRot = cm.pivot.userData.popped ? -Math.PI * 0.48 : 0;
        const targetY = cm.pivot.userData.popped ? 0.46 : 0.18;
        cm.pivot.rotation.x = THREE.MathUtils.lerp(cm.pivot.rotation.x, targetRot, lerpSpeed);
        cm.pivot.position.y = THREE.MathUtils.lerp(cm.pivot.position.y, targetY, lerpSpeed);
      }
    } else if (st.family === 'lights' && layoutRefs.bulbEntries) {
      layoutRefs.bulbEntries.forEach((be, idx) => {
        if (be.halo.visible) {
          const s = (0.95 + Math.sin(clock * 4 + idx * 0.9) * 0.12) * (be.glass.geometry.parameters.radius * 4.4);
          be.halo.scale.set(s, s, 1);
        }
      });
    }
  }

  return {
    group: root,
    mount,
    syncVisuals,
    highlightHint,
    wobble,
    triggerBurstOnObject,
    update,
    get interactables() { return interactables; },
    get layoutRefs() { return layoutRefs; },
  };
}
