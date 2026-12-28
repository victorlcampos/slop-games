// Expressive Illumination-2018-inspired 3D Grinch & Max character rigs.
// Sculpted continuous organic geometry, proper horizontal expressive eyebrows,
// seamless bent TubeGeometry arms, crisp 3D extruded Gingerbread Santa Cookie,
// and MeshPhysicalMaterial velvet fur sheen at 60 FPS on mobile.

import * as THREE from 'three';

/** Creates a crisp, vivid, 3D extruded Gingerbread Santa Cookie prop (reference homage!). */
export function createCookieProp(textures, scale = 1) {
  const group = new THREE.Group();

  // Authentic gingerbread figure silhouette extruded in true 3D thickness.
  const s = new THREE.Shape();
  s.moveTo(0, 0.52);
  s.quadraticCurveTo(0.18, 0.36, 0.2, 0.17);
  s.quadraticCurveTo(0.45, 0.18, 0.48, 0.04);
  s.quadraticCurveTo(0.48, -0.09, 0.27, -0.11);
  s.lineTo(0.32, -0.42);
  s.quadraticCurveTo(0.3, -0.54, 0.1, -0.52);
  s.quadraticCurveTo(0, -0.47, -0.1, -0.52);
  s.quadraticCurveTo(-0.3, -0.54, -0.32, -0.42);
  s.lineTo(-0.27, -0.11);
  s.quadraticCurveTo(-0.48, -0.09, -0.48, 0.04);
  s.quadraticCurveTo(-0.45, 0.18, -0.2, 0.17);
  s.quadraticCurveTo(-0.18, 0.36, 0, 0.52);

  const biscuitGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  biscuitGeo.center();

  const biscuitMat = new THREE.MeshStandardMaterial({
    color: 0xb56224,
    roughness: 0.75,
    metalness: 0.0,
  });
  const biscuit = new THREE.Mesh(biscuitGeo, biscuitMat);
  group.add(biscuit);

  // Vivid un-washed-out sugar icing face + red suit plane hugging front & back cleanly.
  const icingMat = new THREE.MeshStandardMaterial({
    map: textures.cookie,
    transparent: true,
    alphaTest: 0.35,
    roughness: 0.55,
    metalness: 0.0,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.12), icingMat);
  front.position.z = 0.072;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.12), icingMat);
  back.rotation.y = Math.PI;
  back.position.z = -0.072;

  // Real glossy 3D red cherry button nose popping out of the cookie!
  const cherryNose = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 12, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xef2323, roughness: 0.18, clearcoat: 1.0 })
  );
  cherryNose.position.set(0, 0.07, 0.095);

  group.add(front, back, cherryNose);
  group.scale.setScalar(scale);
  return group;
}

/** Builds a smooth beveled 5-point 3D Christmas Star. */
export function createStarMesh(radius = 0.45, color = 0xffd54f) {
  const shape = new THREE.Shape();
  const spikes = 5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.46;
    const a = (i / (spikes * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.26,
    bevelEnabled: true,
    bevelThickness: radius * 0.09,
    bevelSize: radius * 0.07,
    bevelSegments: 2,
  });
  geo.center();

  const mat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: 0xff9800,
    emissiveIntensity: 0.5,
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 0.7,
  });
  return new THREE.Mesh(geo, mat);
}

/** Builds a glowing 3D Heart mesh for the Grinch's "3 sizes bigger" finale! */
function createHeartMesh() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(0.45, -0.05, 0.52, 0.38, 0.24, 0.45);
  s.bezierCurveTo(0.08, 0.49, 0, 0.34, 0, 0.26);
  s.bezierCurveTo(0, 0.34, -0.08, 0.49, -0.24, 0.45);
  s.bezierCurveTo(-0.52, 0.38, -0.45, -0.05, 0, -0.35);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  geo.center();

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 0.75,
    roughness: 0.18,
    clearcoat: 0.9,
  });
  return new THREE.Mesh(geo, mat);
}

/** Builds a seamless organic bent arm + fuzzy hand with stubby green fingers. */
function buildOrganicArm(side, furMat) {
  const armGroup = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.22, -0.18, 0.14),
    new THREE.Vector3(side * 0.18, -0.34, 0.42),
    new THREE.Vector3(side * 0.08, -0.24, 0.62),
  ]);
  const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.105, 10, false), furMat);
  armGroup.add(limb);

  // Soft shoulder cap blending cleanly into torso
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), furMat);
  armGroup.add(shoulder);

  // Fuzzy hand + 3 cute stubby green fingers at the wrist tip
  const hand = new THREE.Group();
  hand.position.set(side * 0.08, -0.24, 0.64);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), furMat);
  palm.scale.set(1.05, 0.85, 1.15);
  hand.add(palm);

  for (let f = -1; f <= 1; f++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 4, 6), furMat);
    finger.position.set(f * 0.06, 0.02, 0.11);
    finger.rotation.x = Math.PI / 2 - 0.2;
    hand.add(finger);
  }
  armGroup.add(hand);
  return { armGroup, hand };
}

/** Builds the expressive Illumination-2018-inspired 3D fuzzy green Grinch. */
export function createGrinch(textures) {
  const root = new THREE.Group();

  const furMat = new THREE.MeshPhysicalMaterial({
    color: 0x72db1e,
    map: textures.furMap,
    bumpMap: textures.furBump,
    bumpScale: 0.038,
    roughness: 0.78,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xdcff6b),
  });
  const softLightFurMat = new THREE.MeshPhysicalMaterial({
    color: 0x95ec3b,
    bumpMap: textures.furBump,
    bumpScale: 0.03,
    roughness: 0.82,
    sheen: 1.0,
    sheenColor: new THREE.Color(0xebff94),
  });
  const darkFurMat = new THREE.MeshPhysicalMaterial({
    color: 0x2f7d0a,
    bumpMap: textures.furBump,
    bumpScale: 0.035,
    roughness: 0.85,
    sheen: 0.7,
    sheenColor: new THREE.Color(0x88e629),
  });
  const eyeYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff56b,
    emissive: 0xb39f00,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2f8a14, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b1208, roughness: 0.12 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mouthDarkMat = new THREE.MeshStandardMaterial({ color: 0x451214, roughness: 0.65 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfffbe8, roughness: 0.3 });
  const redVelvetMat = new THREE.MeshPhysicalMaterial({
    color: 0xd91c24,
    roughness: 0.7,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xff7d7d),
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
  const whiteFluffMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffaf2,
    roughness: 0.9,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xffffff),
  });

  // ---- Torso (smooth slender pear-shaped silhouette)
  const bodyPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.52, 0.06),
    new THREE.Vector2(0.64, 0.38),
    new THREE.Vector2(0.52, 0.8),
    new THREE.Vector2(0.32, 1.18),
    new THREE.Vector2(0.22, 1.48),
    new THREE.Vector2(0.18, 1.66),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 28), furMat);
  torso.castShadow = true;
  root.add(torso);

  // Cozy festive red-and-gold knitted scarf with a dangling tail!
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.088, 12, 24), redVelvetMat);
  scarfRing.rotation.x = Math.PI / 2 + 0.12;
  scarfRing.position.set(0, 1.38, 0.02);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.06), redVelvetMat);
  scarfTail.position.set(-0.22, 1.14, 0.24);
  scarfTail.rotation.z = -0.18;
  scarfTail.rotation.x = -0.25;
  const scarfStripe = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.07, 0.068), goldTrimMat);
  scarfStripe.position.set(-0.24, 1.0, 0.27);
  scarfStripe.rotation.copy(scarfTail.rotation);
  root.add(scarfRing, scarfTail, scarfStripe);

  // ---- Smooth Continuous Pear-Shaped Head Assembly
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.62, 0.04);
  root.add(headPivot);

  const headPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.34, 0.06),
    new THREE.Vector2(0.55, 0.24), // soft blended cheeks built directly into silhouette!
    new THREE.Vector2(0.52, 0.44),
    new THREE.Vector2(0.41, 0.66),
    new THREE.Vector2(0.29, 0.86),
    new THREE.Vector2(0.14, 0.99),
    new THREE.Vector2(0.0, 1.03),
  ];
  const skull = new THREE.Mesh(new THREE.LatheGeometry(headPts, 28), furMat);
  skull.scale.set(1.06, 1.0, 0.94);
  skull.castShadow = true;
  headPivot.add(skull);

  // Subtle blended cheek-fur whiskers on both sides
  for (const side of [-1, 1]) {
    const whisker1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), softLightFurMat);
    whisker1.position.set(side * 0.54, 0.31, 0.06);
    whisker1.rotation.z = -side * 1.32;
    const whisker2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 8), furMat);
    whisker2.position.set(side * 0.5, 0.2, 0.08);
    whisker2.rotation.z = -side * 1.65;
    headPivot.add(whisker1, whisker2);
  }

  // Soft blended snout & tiny upturned olive nose
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), softLightFurMat);
  muzzle.position.set(0, 0.29, 0.37);
  muzzle.scale.set(1.18, 0.68, 0.72);
  headPivot.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10), darkFurMat);
  nose.position.set(0, 0.42, 0.52);
  nose.scale.set(1.22, 0.78, 0.85);
  headPivot.add(nose);

  // ---- Big Expressive Glossy Yellow-Green Eyes + PROPER Horizontal Eyebrows!
  const eyes = [];
  const eyelids = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.165, 0.57, 0.36);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 14), eyeYellowMat);
    eyeball.scale.set(1.0, 1.12, 0.88);
    eyeGroup.add(eyeball);

    const pupilGroup = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10), irisMat);
    iris.position.z = 0.092;
    iris.scale.set(1, 1.05, 0.42);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), pupilMat);
    pupil.position.z = 0.11;
    pupil.scale.set(1, 1.05, 0.38);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), catchlightMat);
    shine.position.set(0.028, 0.036, 0.125);
    pupilGroup.add(iris, pupil, shine);
    eyeGroup.add(pupilGroup);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      furMat
    );
    lid.scale.set(1.02, 1.13, 0.92);
    lid.rotation.x = -0.78;
    eyeGroup.add(lid);

    // CapsuleGeometry starts vertical — rotate PI/2 so it forms a sleek HORIZONTAL eyebrow!
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 10), darkFurMat);
    brow.position.set(side * 0.175, 0.72, 0.43);
    brow.rotation.z = Math.PI / 2;
    headPivot.add(eyeGroup, brow);

    eyes.push(pupilGroup);
    eyelids.push(lid);
    brows.push(brow);
  }

  // ---- Iconic Curved Grinch Smile + Animated Lip-Sync Mouth!
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.2, 0.44);
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.26, 0.05, -0.05),
    new THREE.Vector3(0, -0.06, 0.06),
    new THREE.Vector3(0.26, 0.08, -0.05)
  );
  const smileRim = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 16, 0.024, 8, false), darkFurMat);
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10), mouthDarkMat);
  mouthCavity.scale.set(1.38, 0.42, 0.35);
  mouthCavity.position.y = -0.01;
  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.06), teethMat);
  upperTeeth.position.set(0, 0.02, 0.035);
  mouthGroup.add(smileRim, mouthCavity, upperTeeth);
  headPivot.add(mouthGroup);

  // ---- Iconic 3-Strand Bouncy Emerald Head Tuft!
  const tuftPivot = new THREE.Group();
  tuftPivot.position.set(0, 0.99, 0.0);
  const tuftSpecs = [
    { x:  0.00, h: 0.44, rz:  0.16, rx: -0.08 },
    { x: -0.07, h: 0.34, rz:  0.46, rx:  0.08 },
    { x:  0.07, h: 0.30, rz: -0.34, rx:  0.10 },
  ];
  for (const sp of tuftSpecs) {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(0.038, sp.h, 8), furMat);
    strand.position.set(sp.x, sp.h * 0.44, 0);
    strand.rotation.set(sp.rx, 0, sp.rz);
    tuftPivot.add(strand);
  }
  headPivot.add(tuftPivot);

  // ---- Crooked Plush Red-and-White Santa Disguise Hat
  const santaHat = new THREE.Group();
  santaHat.position.set(0, 0.82, -0.02);
  santaHat.rotation.z = -0.18;
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.105, 12, 24), whiteFluffMat);
  brim.rotation.x = Math.PI / 2;
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.58, 18), redVelvetMat);
  cone1.position.set(0.04, 0.3, 0);
  cone1.rotation.z = -0.25;
  const hatTip = new THREE.Group();
  hatTip.position.set(0.15, 0.53, 0);
  const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 12), redVelvetMat);
  cone2.position.set(0.14, -0.05, 0);
  cone2.rotation.z = -2.1;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), whiteFluffMat);
  pom.position.set(0.28, -0.15, 0);
  hatTip.add(cone2, pom);
  santaHat.add(brim, cone1, hatTip);
  santaHat.visible = false;
  headPivot.add(santaHat);

  // ---- Seamless Organic Arms & Hands (+ Held 3D Gingerbread Santa Cookie!)
  const left = buildOrganicArm(-1, furMat);
  left.armGroup.position.set(-0.34, 1.18, 0.04);
  const right = buildOrganicArm(1, furMat);
  right.armGroup.position.set(0.34, 1.18, 0.04);

  const heldCookie = createCookieProp(textures, 0.78);
  heldCookie.position.set(0.16, 0.2, 0.16);
  heldCookie.rotation.z = -0.12;
  right.hand.add(heldCookie);

  root.add(left.armGroup, right.armGroup);

  // ---- Glowing Chest Heart (Epilogue 3-Sizes-Bigger Climax!)
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, 0.88, 0.56);
  const heartMesh = createHeartMesh();
  const heartHaloMat = new THREE.SpriteMaterial({
    map: textures.bokeh,
    color: 0xff4d6d,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const heartHalo = new THREE.Sprite(heartHaloMat);
  heartHalo.scale.set(1.4, 1.4, 1);
  heartGroup.add(heartHalo, heartMesh);
  heartGroup.visible = false;
  root.add(heartGroup);

  // ---- Animation State
  let mood = 'scheming';
  let speaking = false;
  let blinkTimer = 2.6;
  let blinkProgress = 0;
  let cheerPulse = 0;
  let heartLevel = 0;
  const targetLook = new THREE.Vector3(0, -0.3, 3);
  const curLook = new THREE.Vector3(0, -0.3, 3);
  let clock = 0;

  function setMood(nextMood, durationBoost = 0) {
    mood = nextMood;
    if (durationBoost > 0) cheerPulse = durationBoost;
  }
  function setSpeaking(flag) { speaking = !!flag; }
  function setHoldingCookie(flag) { heldCookie.visible = !!flag; }
  function setSantaHat(flag) { santaHat.visible = !!flag; tuftPivot.visible = !flag; }
  function setHeartSize(level) {
    heartLevel = Math.max(0, Math.min(3, level));
    heartGroup.visible = heartLevel > 0;
  }
  function lookAtPoint(x, y, z) { targetLook.set(x, y, z); }

  function update(dt) {
    clock += dt;
    if (cheerPulse > 0) cheerPulse = Math.max(0, cheerPulse - dt);

    const breath = Math.sin(clock * 2.2);
    torso.scale.set(1 + breath * 0.016, 1 + breath * 0.014, 1 + breath * 0.016);

    curLook.lerp(targetLook, Math.min(1, dt * 6));
    const lookYaw = THREE.MathUtils.clamp(curLook.x * 0.14, -0.35, 0.35);
    const lookPitch = THREE.MathUtils.clamp(-curLook.y * 0.07 + 0.08, -0.18, 0.28);

    headPivot.rotation.y = lookYaw + Math.sin(clock * 0.9) * 0.04;
    headPivot.rotation.x = lookPitch + breath * 0.022;
    headPivot.rotation.z = mood === 'giggle' || mood === 'happy'
      ? Math.sin(clock * 5.2) * 0.08
      : Math.sin(clock * 1.1) * 0.03;

    for (const p of eyes) {
      p.rotation.y = lookYaw * 0.7;
      p.rotation.x = lookPitch * 0.65;
    }

    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinkProgress = 1;
      blinkTimer = 2.5 + Math.random() * 2.5;
    }
    if (blinkProgress > 0) blinkProgress = Math.max(0, blinkProgress - dt * 6.5);
    const blinkAmt = Math.sin(blinkProgress * Math.PI);

    // Positive browTilt = inner ends dip DOWN (classic mischievous V-brow Grinch!).
    // Negative browTilt = outer ends relax / warm happy arch.
    let browTilt = 0.28;
    let browY = 0.72;
    let lidBase = -0.64;
    let mouthScaleY = 0.36;
    let mouthScaleX = 1.25;

    if (mood === 'scheming') {
      browTilt = 0.32;
      browY = 0.71;
      lidBase = -0.56;
      mouthScaleY = 0.34;
      mouthScaleX = 1.38;
    } else if (mood === 'happy' || mood === 'heartGrown') {
      browTilt = -0.14;
      browY = 0.77;
      lidBase = -0.84;
      mouthScaleY = 0.72;
      mouthScaleX = 1.42;
    } else if (mood === 'giggle') {
      browTilt = 0.08;
      browY = 0.75;
      lidBase = -0.72;
      mouthScaleY = 0.56 + Math.abs(Math.sin(clock * 12)) * 0.3;
      mouthScaleX = 1.36;
    } else if (mood === 'surprised') {
      browTilt = -0.22;
      browY = 0.8;
      lidBase = -0.95;
      mouthScaleY = 0.85;
      mouthScaleX = 0.74;
    } else if (mood === 'touched') {
      browTilt = -0.18;
      browY = 0.76;
      lidBase = -0.78;
      mouthScaleY = 0.48;
      mouthScaleX = 1.15;
    }

    if (speaking) {
      const talkWave = Math.abs(Math.sin(clock * 14.5)) * 0.52 + Math.abs(Math.sin(clock * 8.3)) * 0.22;
      mouthScaleY = Math.max(mouthScaleY, 0.34 + talkWave);
      headPivot.rotation.x += Math.sin(clock * 10) * 0.025;
    }

    // Horizontal base (PI/2): left brow (x<0) tilts clockwise (-tilt) so inner end dips down!
    brows[0].rotation.z = Math.PI / 2 - browTilt;
    brows[1].rotation.z = Math.PI / 2 + browTilt;
    brows[0].position.y = browY;
    brows[1].position.y = browY;

    for (const lid of eyelids) {
      lid.rotation.x = THREE.MathUtils.lerp(lidBase, 0.3, blinkAmt);
    }
    mouthCavity.scale.set(mouthScaleX, mouthScaleY, 0.35);
    mouthGroup.rotation.z = mood === 'scheming' ? 0.07 : 0;

    tuftPivot.rotation.z = Math.sin(clock * 3.4) * 0.12 - headPivot.rotation.z * 0.8;
    hatTip.rotation.z = Math.sin(clock * 2.8) * 0.12;

    if (heldCookie.visible) {
      right.armGroup.rotation.set(-0.32 + Math.sin(clock * 2.3) * 0.06, -0.12, 0.16);
      left.armGroup.rotation.set(0.08 + Math.sin(clock * 1.9) * 0.05, 0.12, -0.08);
    } else if (cheerPulse > 0 || mood === 'happy' || mood === 'heartGrown') {
      const wave = Math.sin(clock * 8.5) * 0.22;
      left.armGroup.rotation.set(-0.62 + wave, 0.18, -0.35);
      right.armGroup.rotation.set(-0.62 - wave, -0.18, 0.35);
    } else {
      const rub = Math.sin(clock * 5.2) * 0.1;
      left.armGroup.rotation.set(-0.08 + rub, 0.26, -0.05);
      right.armGroup.rotation.set(-0.08 - rub, -0.26, 0.05);
    }

    if (heartLevel > 0) {
      const beat = 1 + Math.pow(Math.max(0, Math.sin(clock * (3.2 + heartLevel * 0.9))), 6) * 0.22;
      const baseScale = (0.32 + heartLevel * 0.26) * beat;
      heartMesh.scale.setScalar(baseScale);
      heartMesh.rotation.y = Math.sin(clock * 1.8) * 0.26;
      heartHalo.scale.setScalar(baseScale * 3.2);
      heartHaloMat.opacity = 0.45 + heartLevel * 0.18;
    }
  }

  return {
    group: root,
    setMood,
    setSpeaking,
    setHoldingCookie,
    setSantaHat,
    setHeartSize,
    lookAtPoint,
    update,
  };
}

/** Builds adorable scruffy brown puppy Max with his single tied red-ribbon twig antler! */
export function createMax() {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshPhysicalMaterial({
    color: 0xc27b3c,
    roughness: 0.82,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xf6c78d),
  });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0xecc28e, roughness: 0.78 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0x7c471f, roughness: 0.86 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b120d, roughness: 0.15 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const redMat = new THREE.MeshPhysicalMaterial({ color: 0xd91c24, roughness: 0.6, sheen: 0.8 });
  const twigMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.88 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), coatMat);
  body.scale.set(0.95, 1.05, 1.25);
  body.position.set(0, 0.36, 0);
  root.add(body);

  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), snoutMat);
    paw.scale.set(1.0, 0.72, 1.35);
    paw.position.set(side * 0.2, 0.12, 0.38);
    root.add(paw);
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 18), redMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.58, 0.14);
  root.add(collar);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.38, -0.4);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 8), earMat);
  tail.position.set(0, 0.16, -0.1);
  tail.rotation.x = -0.65;
  tailPivot.add(tail);
  root.add(tailPivot);

  const head = new THREE.Group();
  head.position.set(0, 0.76, 0.2);
  root.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), coatMat);
  head.add(cranium);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), snoutMat);
  muzzle.position.set(0, -0.06, 0.24);
  muzzle.scale.set(1.1, 0.85, 1.05);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), darkMat);
  nose.position.set(0, -0.01, 0.38);
  head.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), darkMat);
    eye.position.set(side * 0.12, 0.07, 0.24);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), shineMat);
    gl.position.set(side * 0.132, 0.09, 0.285);
    head.add(eye, gl);
  }

  const ears = [];
  for (const side of [-1, 1]) {
    const ep = new THREE.Group();
    ep.position.set(side * 0.26, 0.08, 0.02);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.26, 6, 10), earMat);
    ear.position.set(side * 0.04, -0.15, 0);
    ear.rotation.z = side * 0.22;
    ep.add(ear);
    head.add(ep);
    ears.push(ep);
  }

  // Iconic single crooked wooden reindeer antler tied with a red ribbon!
  const antlerGroup = new THREE.Group();
  antlerGroup.position.set(0, 0.27, 0.04);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.42, 8), twigMat);
  stem.position.y = 0.2;
  stem.rotation.z = -0.1;
  const fork1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 6), twigMat);
  fork1.position.set(-0.08, 0.26, 0);
  fork1.rotation.z = 0.72;
  const fork2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.2, 6), twigMat);
  fork2.position.set(0.09, 0.34, 0.02);
  fork2.rotation.z = -0.68;
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 8, 12), redMat);
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = 0.04;
  antlerGroup.add(stem, fork1, fork2, ribbon);
  head.add(antlerGroup);

  let clock = 0;
  let excited = 0;

  function bounce(duration = 1.4) {
    excited = Math.max(excited, duration);
  }

  function update(dt) {
    clock += dt;
    if (excited > 0) excited = Math.max(0, excited - dt);
    const wagSpeed = excited > 0 ? 18 : 7.5;
    tailPivot.rotation.z = Math.sin(clock * wagSpeed) * (excited > 0 ? 0.65 : 0.35);
    const hop = excited > 0 ? Math.abs(Math.sin(clock * 11)) * 0.24 : 0;
    root.position.y = (root.userData.baseY || 0) + hop;
    head.rotation.z = Math.sin(clock * 2.1) * 0.08;
    ears[0].rotation.z = 0.08 + Math.sin(clock * (excited > 0 ? 12 : 3)) * 0.14;
    ears[1].rotation.z = -0.08 - Math.sin(clock * (excited > 0 ? 12 : 3)) * 0.14;
  }

  return { group: root, bounce, update };
}
