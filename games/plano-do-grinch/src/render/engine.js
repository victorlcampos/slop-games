// Three.js WebGL cinema renderer: ACESFilmicToneMapping, procedural PMREM studio reflections,
// 3-point movie lighting, responsive Portrait & Landscape framing, swipe/tap raycasting,
// and an adaptive 60 FPS performance guard for mobile devices.

import * as THREE from 'three';
import { createPerfGuard, fovForAspect, readDevice } from '../display.js';
import { createTextureBank } from './textures.js';
import { createGrinch, createMax } from './characters.js';
import { createRoom } from './room.js';
import { createBoard3D } from './board3d.js';

/** Builds an offline procedural PMREM environment (warm hearth + cool snowy skylight). */
function buildStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x162238);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb366, side: THREE.DoubleSide })
  );
  warmPanel.position.set(-5, 3, 2);
  warmPanel.lookAt(0, 0, 0);

  const coolPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 6),
    new THREE.MeshBasicMaterial({ color: 0x6ec6ff, side: THREE.DoubleSide })
  );
  coolPanel.position.set(5, 4, -2);
  coolPanel.lookAt(0, 0, 0);

  const goldTop = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe49e, side: THREE.DoubleSide })
  );
  goldTop.position.set(0, 6, 1);
  goldTop.rotation.x = Math.PI / 2;

  envScene.add(warmPanel, coolPanel, goldTop);
  const envTex = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return envTex;
}

export function createEngine(canvas, { onInteract = () => {}, onSwipe = () => {} } = {}) {
  const tier = readDevice();
  const initialDpr = Math.min(window.devicePixelRatio || 1, tier.maxPixelRatio);
  const perf = createPerfGuard(initialDpr, 1.0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: tier.antialias,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(initialDpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = tier.shadows;
  if (tier.shadows) renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1b2e);
  scene.fog = new THREE.FogExp2(0x111f36, 0.032);
  scene.environment = buildStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(48, 9 / 16, 0.1, 60);

  // ---- 3-Point Feature-Film Lighting Rig
  const hemi = new THREE.HemisphereLight(0xffe9c7, 0x1c3554, 1.15);
  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
  keyLight.position.set(-3.2, 7.5, 6.2);
  if (tier.shadows) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
  }
  const rimLight = new THREE.DirectionalLight(0x9be8ff, 1.25);
  rimLight.position.set(4.5, 4.8, -3.5);
  const warmBounce = new THREE.PointLight(0xffbe6b, 1.4, 14, 1.4);
  warmBounce.position.set(0, 2.4, 4.2);
  scene.add(hemi, keyLight, rimLight, warmBounce);

  const textures = createTextureBank();
  const room = createRoom(textures, tier);
  const grinch = createGrinch(textures);
  const max = createMax();
  const board = createBoard3D(textures, room);

  scene.add(room.group, grinch.group, max.group, board.group);

  // ---- Camera & Character Layout (Portrait Phone vs Wide Landscape!)
  let sceneMode = 'menu';
  let lastW = 0;
  let lastH = 0;
  const camTargetPos = new THREE.Vector3(0, 5.2, 8.2);
  const camTargetLook = new THREE.Vector3(0, 1.3, 0);
  const camLookCur = new THREE.Vector3(0, 1.3, 0);

  function computeFraming(w, h) {
    const aspect = w / Math.max(1, h);
    const portrait = aspect < 0.95;
    camera.aspect = aspect;
    camera.fov = fovForAspect(aspect);
    camera.updateProjectionMatrix();

    if (sceneMode === 'menu' || sceneMode === 'prologue' || sceneMode === 'epilogue') {
      board.group.visible = false;
      grinch.group.position.set(portrait ? -0.35 : -0.65, portrait ? 0.18 : 0.1, -0.4);
      grinch.group.scale.setScalar(portrait ? 0.92 : 1.1);
      max.group.position.set(portrait ? 1.05 : 1.45, portrait ? 0.12 : 0.05, 0.05);
      max.group.userData.baseY = max.group.position.y;
      max.group.scale.setScalar(0.92);

      camTargetPos.set(0, portrait ? 2.2 : 2.0, portrait ? 6.8 : 5.4);
      camTargetLook.set(0, portrait ? 0.92 : 1.25, -0.4);
    } else if (sceneMode === 'tree' || sceneMode === 'fireplace') {
      // Front-facing focal stages (Tree of Lights & Fireplace Mantel)
      board.group.visible = true;
      grinch.group.position.set(portrait ? -1.4 : -2.65, portrait ? 2.2 : 0.65, -2.3);
      grinch.group.scale.setScalar(portrait ? 0.85 : 1.12);
      max.group.position.set(portrait ? 1.65 : 2.55, portrait ? 2.15 : 0.25, -2.0);
      max.group.userData.baseY = max.group.position.y;
      max.group.scale.setScalar(0.84);

      camTargetPos.set(0, portrait ? 2.35 : 2.1, portrait ? 9.1 : 6.9);
      camTargetLook.set(0, portrait ? 1.05 : 1.35, 0.3);
    } else {
      // Angled tabletop puzzles (Sled Pack, Cookie Kitchen, Presents Sack, Banquet Floor)
      board.group.visible = true;
      grinch.group.position.set(portrait ? -0.48 : -2.65, portrait ? 0.55 : -0.15, portrait ? -1.95 : -1.25);
      grinch.group.scale.setScalar(portrait ? 1.0 : 0.92);
      max.group.position.set(portrait ? 1.42 : 2.15, portrait ? 0.25 : 0.1, portrait ? -1.55 : -1.55);
      max.group.userData.baseY = max.group.position.y;
      max.group.scale.setScalar(0.88);

      camTargetPos.set(0, portrait ? 6.75 : 5.45, portrait ? 7.85 : 6.45);
      camTargetLook.set(0, portrait ? 0.32 : 0.48, portrait ? 0.65 : 0.72);
    }
  }

  function resize(force = false) {
    const w = window.innerWidth || 390;
    const h = window.innerHeight || 844;
    if (!force && w === lastW && h === lastH) return;
    lastW = w;
    lastH = h;
    renderer.setSize(w, h, false);
    computeFraming(w, h);
  }

  function setSceneMode(nextMode) {
    sceneMode = nextMode;
    room.setModeScene(nextMode);
    computeFraming(lastW || window.innerWidth || 390, lastH || window.innerHeight || 844);
  }

  // ---- Pointer Raycasting & Swipe Detection
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointerDown = null;

  function toNdc(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  function pickAt(clientX, clientY) {
    toNdc(clientX, clientY);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(board.interactables, false);
    return hits[0] || null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointerDown = { x: e.clientX, y: e.clientY, t: performance.now(), hit: pickAt(e.clientX, e.clientY) };
    toNdc(e.clientX, e.clientY);
    grinch.lookAtPoint(ndc.x * 2.5, ndc.y * 2.0, 3);
  });

  canvas.addEventListener('pointermove', (e) => {
    toNdc(e.clientX, e.clientY);
    grinch.lookAtPoint(ndc.x * 2.5, ndc.y * 2.0, 3);
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!pointerDown) return;
    const dx = e.clientX - pointerDown.x;
    const dy = e.clientY - pointerDown.y;
    const dist = Math.hypot(dx, dy);
    const downHit = pointerDown.hit;
    pointerDown = null;

    // Swipe gesture (ideal for 10+ & Adult Ice-Slider puzzles on phone!)
    if (dist > 34) {
      const dir = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down' : 'up');
      // If dragging a preschool match piece onto a slot, check release hit first!
      const upHit = pickAt(e.clientX, e.clientY);
      if (downHit && upHit && downHit.object.userData.kind === 'matchPiece' && upHit.object.userData.kind === 'matchSlot') {
        onInteract({ kind: 'matchDrop', pieceId: downHit.object.userData.id, slotId: upHit.object.userData.id, object: upHit.object.parent });
        return;
      }
      if (downHit && upHit && downHit.object.userData.kind === 'polyPiece' && upHit.object.userData.kind === 'polyCell') {
        onInteract({ kind: 'polyDrop', pieceId: downHit.object.userData.id, col: upHit.object.userData.col, row: upHit.object.userData.row, object: upHit.object.parent });
        return;
      }
      onSwipe(dir);
      return;
    }

    const hit = pickAt(e.clientX, e.clientY) || downHit;
    if (hit) {
      onInteract({ ...hit.object.userData, object: hit.object.parent, point: hit.point });
    }
  });

  // ---- Main 60 FPS Loop with Resize Polling & Adaptive DPR Guard
  let rafId = 0;
  let lastTime = 0;
  let running = false;

  function step(now) {
    if (!running) return;
    rafId = requestAnimationFrame(step);

    // Poll window dimensions every frame — mobile browsers fire resize before dimensions settle!
    resize(false);

    const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    const p = perf.sample(rawDt);
    if (p.changed) renderer.setPixelRatio(p.dpr);

    // Smooth cinematic camera transitions between menu, rooms, and finale!
    const camLerp = Math.min(1, dt * 5.2);
    camera.position.lerp(camTargetPos, camLerp);
    camLookCur.lerp(camTargetLook, camLerp);
    camera.lookAt(camLookCur);

    room.update(dt);
    grinch.update(dt);
    max.update(dt);
    board.update(dt);

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    resize(true);
    camera.position.copy(camTargetPos);
    camLookCur.copy(camTargetLook);
    camera.lookAt(camLookCur);
    running = true;
    lastTime = 0;
    rafId = requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  return {
    scene,
    camera,
    renderer,
    room,
    grinch,
    max,
    board,
    tier,
    perf,
    setSceneMode,
    resize,
    start,
    stop,
    get drawCalls() { return renderer.info.render.calls; },
  };
}
