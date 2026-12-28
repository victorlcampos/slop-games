// Cozy Whoville parlor diorama & Mount Crumpit snowy vista.
// Low draw-call InstancedMesh snow, bokeh garland fairy lights, fireplace flame glow,
// arched snowy night window, crooked Christmas tree, and golden celebration confetti pool.

import * as THREE from 'three';
import { createStarMesh } from './characters.js';

export function createRoom(textures, tier) {
  const root = new THREE.Group();

  // ---- Cozy Crooked Crimson Parlor Backdrop (matched to reference movie room!)
  const parlor = new THREE.Group();
  root.add(parlor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.wallpaper,
    roughness: 0.78,
    metalness: 0.04,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), wallMat);
  backWall.position.set(0, 3.6, -4.6);
  parlor.add(backWall);

  // Warm carved wooden wainscot & top molding
  const trimMat = new THREE.MeshStandardMaterial({ map: textures.woodDark, roughness: 0.62 });
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(18, 0.45, 0.45), trimMat);
  topBeam.position.set(0, 7.6, -4.35);
  topBeam.rotation.z = 0.018; // subtle Seussian crook!
  parlor.add(topBeam);

  // ---- Crooked Arched Snowy Window on Left Wall (deep teal starry night!)
  const winGroup = new THREE.Group();
  winGroup.position.set(-3.1, 4.1, -4.45);
  winGroup.rotation.z = 0.055;
  const nightMat = new THREE.MeshBasicMaterial({ color: 0x0d2b45 });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.1), nightMat);
  const winArch = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24, 0, Math.PI), nightMat);
  winArch.position.y = 1.55;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), new THREE.MeshBasicMaterial({ color: 0xfff6d1 }));
  moon.position.set(0.45, 1.1, 0.02);

  // Window mullions & snowy sill
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4b2915, roughness: 0.7 });
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.8, 0.14), frameMat);
  mullionV.position.set(0, 0.3, 0.06);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.14), frameMat);
  mullionH.position.set(0, 0.15, 0.06);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.24, 0.38), new THREE.MeshStandardMaterial({ color: 0xeef7ff, roughness: 0.85 }));
  sill.position.set(0, -1.55, 0.14);

  // Polka-dot curtains flanking the window (direct visual homage to reference!)
  const curtainMat = new THREE.MeshPhysicalMaterial({
    map: textures.curtain,
    roughness: 0.82,
    sheen: 0.7,
    sheenColor: new THREE.Color(0xff9a9a),
  });
  for (const side of [-1, 1]) {
    const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.9, 12, 1, false, 0, Math.PI), curtainMat);
    curtain.position.set(side * 1.28, 0.22, 0.18);
    curtain.rotation.y = side > 0 ? Math.PI * 0.15 : -Math.PI * 0.15;
    curtain.rotation.z = side * 0.06;
    winGroup.add(curtain);
  }
  winGroup.add(winGlass, winArch, moon, mullionV, mullionH, sill);
  parlor.add(winGroup);

  // ---- Crooked Festive Christmas Tree on the Right Background
  const bgTree = new THREE.Group();
  bgTree.position.set(3.25, 0.2, -3.55);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x1a7f37, roughness: 0.78 });
  const tiers = [
    { r: 1.45, h: 1.9, y: 1.35, rz: 0.03 },
    { r: 1.15, h: 1.65, y: 2.5, rz: -0.05 },
    { r: 0.82, h: 1.4, y: 3.55, rz: 0.08 },
    { r: 0.45, h: 1.0, y: 4.45, rz: -0.14 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14), pineMat);
    cone.position.y = t.y;
    cone.rotation.z = t.rz;
    bgTree.add(cone);
  }
  const bgStar = createStarMesh(0.42, 0xffdf4d);
  bgStar.position.set(-0.08, 5.08, 0.05);
  bgTree.add(bgStar);
  parlor.add(bgTree);

  // ---- Cozy Flickering Fireplace Glow on Left Midground
  const fireLight = new THREE.PointLight(0xff8c32, 3.8, 12, 1.5);
  fireLight.position.set(-3.8, 1.6, -1.8);
  parlor.add(fireLight);

  // ---- Draped Multicolored Christmas Garland Fairy Lights (Bokeh Halos!)
  const bulbColors = [0xff3b3b, 0xffd53b, 0x38d969, 0x38b6ff, 0xff5ec4];
  const bokehSprites = [];
  const garlandCount = 16;
  const garlandGeo = new THREE.SphereGeometry(0.11, 10, 8);
  for (let i = 0; i < garlandCount; i++) {
    const u = i / (garlandCount - 1);
    const x = -5.6 + u * 11.2;
    const sag = Math.sin(u * Math.PI * 2) * 0.45 - Math.sin(u * Math.PI) * 0.38;
    const y = 6.2 + sag;
    const z = -4.15;
    const hex = bulbColors[i % bulbColors.length];
    const mat = new THREE.MeshBasicMaterial({ color: hex });
    const bulb = new THREE.Mesh(garlandGeo, mat);
    bulb.position.set(x, y, z);
    parlor.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.bokeh,
        color: hex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(x, y, z + 0.06);
    halo.scale.set(1.05, 1.05, 1);
    parlor.add(halo);
    bokehSprites.push({ sprite: halo, phase: i * 0.72, base: 1.0 });
  }

  // Extra twinkling tree bokeh ornaments on background tree
  for (let i = 0; i < 10; i++) {
    const u = i / 10;
    const a = i * 1.9;
    const r = (1 - u * 0.75) * 1.05;
    const hex = bulbColors[(i + 2) % bulbColors.length];
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.bokeh,
        color: hex,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(3.25 + Math.cos(a) * r, 1.2 + u * 3.3, -3.55 + Math.sin(a) * r * 0.5 + 0.5);
    halo.scale.set(0.75, 0.75, 1);
    parlor.add(halo);
    bokehSprites.push({ sprite: halo, phase: i * 1.15, base: 0.75 });
  }

  // ---- Foreground Cozy Wooden Tabletop + Plush Red Velvet Heist Sack
  const tableMat = new THREE.MeshStandardMaterial({
    map: textures.woodWarm,
    roughness: 0.42,
    metalness: 0.06,
  });
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(14, 0.55, 7.6), tableMat);
  tabletop.position.set(0, -0.32, 0.9);
  tabletop.receiveShadow = true;
  parlor.add(tabletop);

  // Plush overflowing red heist sack on the side of the table!
  const sackGroup = new THREE.Group();
  sackGroup.position.set(3.05, 0.35, -0.85);
  const sackMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc1820,
    roughness: 0.76,
    sheen: 0.95,
    sheenColor: new THREE.Color(0xff7d85),
  });
  const sackBody = new THREE.Mesh(new THREE.SphereGeometry(0.74, 18, 14), sackMat);
  sackBody.scale.set(1.05, 1.12, 0.95);
  sackBody.position.y = 0.28;
  const sackNeck = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 18), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.4 }));
  sackNeck.rotation.x = Math.PI / 2;
  sackNeck.position.y = 0.92;
  const sackRuffle = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.36, 14, 1, true), sackMat);
  sackRuffle.rotation.x = Math.PI;
  sackRuffle.position.y = 1.05;
  const sackGlowMat = new THREE.SpriteMaterial({
    map: textures.bokeh,
    color: 0xffd54f,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sackGlow = new THREE.Sprite(sackGlowMat);
  sackGlow.position.set(0, 1.15, 0.1);
  sackGlow.scale.set(1.8, 1.8, 1);
  sackGroup.add(sackBody, sackNeck, sackRuffle, sackGlow);
  parlor.add(sackGroup);

  // ---- Mount Crumpit Snowy Vista (visible on Title Menu & Heart-Growing Epilogue!)
  const crumpit = new THREE.Group();
  crumpit.visible = false;
  root.add(crumpit);

  const snowMat = new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: 0.85 });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(6.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), snowMat);
  hill.scale.set(1.3, 0.36, 1.0);
  hill.position.set(0, -1.9, -0.5);
  crumpit.add(hill);

  // Distant twinkling Whoville cottages + snow-laden crooked pine trees + moon on Mount Crumpit!
  const cottageWall = new THREE.MeshStandardMaterial({ color: 0x5c362c, roughness: 0.78 });
  const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffdf70 });
  const pineVistaMat = new THREE.MeshStandardMaterial({ color: 0x165e33, roughness: 0.8 });
  const housePositions = [[-2.6, 0.45, -4.6], [-1.35, 0.3, -5.4], [1.65, 0.32, -5.2], [2.85, 0.5, -4.5]];
  for (const [hx, hy, hz] of housePositions) {
    const h = new THREE.Group();
    h.position.set(hx, hy, hz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.85), cottageWall);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.88, 4), snowMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.84;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.36), windowGlow);
    w.position.set(0, 0.04, 0.44);
    const wHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.bokeh,
        color: 0xffcf5c,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    wHalo.position.set(0, 0.04, 0.5);
    wHalo.scale.set(1.2, 1.2, 1);
    h.add(box, roof, w, wHalo);
    crumpit.add(h);
  }
  for (const [px, pz, s] of [[-2.15, -1.7, 1.05], [2.35, -1.9, 1.15], [-3.2, -3.2, 1.3], [3.3, -3.1, 1.25]]) {
    const pt = new THREE.Group();
    pt.position.set(px, -0.05, pz);
    pt.scale.setScalar(s);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.25, 12), pineVistaMat);
    c1.position.y = 0.65;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.05, 12), pineVistaMat);
    c2.position.y = 1.35;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.55, 12), snowMat);
    cap.position.y = 1.92;
    pt.add(c1, c2, cap);
    crumpit.add(pt);
  }
  const vistaMoon = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), new THREE.MeshBasicMaterial({ color: 0xfff6d1 }));
  vistaMoon.position.set(2.2, 4.4, -7.2);
  crumpit.add(vistaMoon);

  // ---- Instanced Falling 3D Snowflakes (1 draw call!)
  const snowCount = tier.snowCount || 140;
  const snowGeo = new THREE.PlaneGeometry(0.14, 0.14);
  const snowSpriteMat = new THREE.MeshBasicMaterial({
    map: textures.bokeh,
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const snowMesh = new THREE.InstancedMesh(snowGeo, snowSpriteMat, snowCount);
  const snowData = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < snowCount; i++) {
    snowData.push({
      x: (Math.random() - 0.5) * 14,
      y: Math.random() * 9 - 0.5,
      z: -4.2 + Math.random() * 8.5,
      vy: 0.38 + Math.random() * 0.55,
      drift: Math.random() * Math.PI * 2,
      scale: 0.55 + Math.random() * 0.85,
    });
  }
  root.add(snowMesh);

  // ---- Instanced Golden Sparkle & Confetti Pool (1 draw call, zero runtime alloc!)
  const sparkCount = tier.sparkleCount || 100;
  const sparkGeo = new THREE.PlaneGeometry(0.22, 0.22);
  const sparkMat = new THREE.MeshBasicMaterial({
    map: textures.bokeh,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  const sparks = Array.from({ length: sparkCount }, () => ({
    life: 0, maxLife: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, scale: 1,
  }));
  const tmpColor = new THREE.Color();
  for (let i = 0; i < sparkCount; i++) {
    sparkMesh.setColorAt(i, tmpColor.setHex(bulbColors[i % bulbColors.length]));
    dummy.position.set(0, -99, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    sparkMesh.setMatrixAt(i, dummy.matrix);
  }
  sparkMesh.instanceColor.needsUpdate = true;
  root.add(sparkMesh);

  let sparkCursor = 0;
  function burst(x, y, z, { count = 22, color = null, spread = 2.6 } = {}) {
    for (let i = 0; i < count; i++) {
      const idx = sparkCursor++ % sparkCount;
      const p = sparks[idx];
      const a = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * spread;
      p.x = x + (Math.random() - 0.5) * 0.25;
      p.y = y + (Math.random() - 0.5) * 0.2;
      p.z = z + (Math.random() - 0.5) * 0.25;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.4 + Math.random() * 2.4;
      p.vz = Math.sin(a) * spd;
      p.maxLife = 0.65 + Math.random() * 0.55;
      p.life = p.maxLife;
      p.scale = 0.7 + Math.random() * 0.9;
      tmpColor.setHex(color || bulbColors[idx % bulbColors.length]);
      sparkMesh.setColorAt(idx, tmpColor);
    }
    sparkMesh.instanceColor.needsUpdate = true;
  }

  let sackPulse = 0;
  function pulseSack(colorHex = 0xffd54f) {
    sackPulse = 1;
    sackGlowMat.color.setHex(colorHex);
    burst(sackGroup.position.x, sackGroup.position.y + 1.1, sackGroup.position.z, { count: 16, color: colorHex, spread: 1.8 });
  }

  function setSackColor(hex) {
    sackGlowMat.color.setHex(hex);
    sackGlowMat.opacity = 0.85;
  }

  function setModeScene(sceneKind) {
    const isVista = sceneKind === 'menu' || sceneKind === 'prologue' || sceneKind === 'epilogue';
    parlor.visible = !isVista;
    crumpit.visible = isVista;
    // Tint fireplace warmth per room
    if (sceneKind === 'cave') fireLight.color.setHex(0x66c2ff);
    else if (sceneKind === 'tree') fireLight.color.setHex(0x74f29b);
    else fireLight.color.setHex(0xff8c32);
  }

  let clock = 0;
  function update(dt) {
    clock += dt;

    // Warm fireplace flicker
    fireLight.intensity = 3.4 + Math.sin(clock * 7.3) * 0.45 + Math.sin(clock * 13.1) * 0.25;
    bgStar.rotation.y = clock * 0.75;

    // Twinkling garland & tree bokeh halos
    for (const b of bokehSprites) {
      const tw = 0.72 + Math.sin(clock * 2.6 + b.phase) * 0.28;
      b.sprite.scale.setScalar(b.base * (0.85 + tw * 0.28));
      b.sprite.material.opacity = 0.42 + tw * 0.45;
    }

    // Sack squash-and-stretch celebration
    if (sackPulse > 0) sackPulse = Math.max(0, sackPulse - dt * 2.8);
    const sp = Math.sin(sackPulse * Math.PI) * 0.18;
    sackGroup.scale.set(1 + sp, 1 - sp * 0.5, 1 + sp);

    // Snowfall
    for (let i = 0; i < snowCount; i++) {
      const s = snowData[i];
      s.y -= s.vy * dt;
      s.x += Math.sin(clock * 0.9 + s.drift) * 0.25 * dt;
      if (s.y < -0.5) {
        s.y = 8.4;
        s.x = (Math.random() - 0.5) * 14;
      }
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      snowMesh.setMatrixAt(i, dummy.matrix);
    }
    snowMesh.instanceMatrix.needsUpdate = true;

    // Sparkle bursts
    let activeSparks = false;
    for (let i = 0; i < sparkCount; i++) {
      const p = sparks[i];
      if (p.life <= 0) continue;
      activeSparks = true;
      p.life -= dt;
      p.vy -= 4.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const frac = Math.max(0, p.life / p.maxLife);
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(p.scale * frac);
      dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, dummy.matrix);
    }
    if (activeSparks) sparkMesh.instanceMatrix.needsUpdate = true;
  }

  return {
    group: root,
    burst,
    pulseSack,
    setSackColor,
    setModeScene,
    update,
  };
}
