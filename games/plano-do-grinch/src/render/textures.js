// Procedural PBR Canvas2D texture studio.
// Generates every material texture once at startup — zero external images,
// zero base64 blobs, movie-grade surface detail at 60 FPS on mobile.

import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { repeat = [1, 1], srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Directional lush emerald-lime fur albedo + bump maps for the Grinch. */
function makeFurTextures() {
  const size = 256;
  const col = makeCanvas(size, size);
  const bmp = makeCanvas(size, size);
  const cctx = col.getContext('2d');
  const bctx = bmp.getContext('2d');

  // Rich Illumination-style vibrant lime-emerald base gradient.
  const grad = cctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#72dc22');
  grad.addColorStop(0.5, '#54be16');
  grad.addColorStop(1, '#3b960e');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random fur strands flowing slightly downward & curved.
  let s = 1337;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 18;
    const bend = (rand() - 0.5) * 6;
    const bright = rand();

    cctx.strokeStyle =
      bright > 0.7 ? 'rgba(182, 255, 86, 0.58)'
      : bright > 0.3 ? 'rgba(110, 218, 34, 0.55)'
      : 'rgba(34, 108, 8, 0.45)';
    cctx.lineWidth = 1.1 + rand() * 1.4;
    cctx.beginPath();
    cctx.moveTo(x, y);
    cctx.quadraticCurveTo(x + bend, y + len * 0.5, x + bend * 0.4, y + len);
    cctx.stroke();

    const gVal = Math.round(90 + bright * 145);
    bctx.strokeStyle = `rgb(${gVal},${gVal},${gVal})`;
    bctx.lineWidth = 1.4;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.quadraticCurveTo(x + bend, y + len * 0.5, x + bend * 0.4, y + len);
    bctx.stroke();
  }

  return {
    map: toTexture(col, { repeat: [2, 2], srgb: true }),
    bumpMap: toTexture(bmp, { repeat: [2, 2], srgb: false }),
  };
}

/** Cozy Whoville crimson wallpaper with golden storybook swirls. */
function makeWallpaperTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#9e191f');
  bg.addColorStop(0.5, '#86131a');
  bg.addColorStop(1, '#6f0f15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical warm damask stripes.
  ctx.fillStyle = 'rgba(255, 200, 120, 0.05)';
  for (let x = 0; x < size; x += 32) {
    ctx.fillRect(x, 0, 14, size);
  }

  // Whimsical curved gold swirls.
  ctx.strokeStyle = 'rgba(245, 194, 88, 0.34)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const drawSwirl = (cx, cy, r, flip = 1) => {
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 2.4; a += 0.14) {
      const rad = r * (1 - a / (Math.PI * 2.9));
      const px = cx + Math.cos(a * flip) * rad;
      const py = cy + Math.sin(a * flip) * rad;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  drawSwirl(64, 64, 34, 1);
  drawSwirl(192, 64, 34, -1);
  drawSwirl(128, 176, 38, 1);
  drawSwirl(24, 212, 26, -1);
  drawSwirl(232, 212, 26, 1);

  return toTexture(c, { repeat: [3, 2], srgb: true });
}

/** Festive crimson polka-dot curtain fabric (matching reference room). */
function makeCurtainTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a4161a';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255, 244, 224, 0.78)';
  const dots = [[24, 24], [88, 24], [56, 64], [120, 64], [24, 104], [88, 104]];
  for (const [x, y] of dots) {
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(c, { repeat: [2, 3], srgb: true });
}

/** Warm inlaid walnut-and-honey oak parquet wood for tables and puzzle trays. */
function makeWoodTexture(tone = 'warm') {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = tone === 'dark' ? '#5c3317' : '#8d5228';
  ctx.fillRect(0, 0, size, size);

  const plankH = 32;
  for (let row = 0; row < size / plankH; row++) {
    const y = row * plankH;
    const shade = (row % 3) * 8 - 8;
    ctx.fillStyle = tone === 'dark'
      ? `rgb(${84 + shade}, ${47 + shade}, ${22 + shade})`
      : `rgb(${144 + shade}, ${88 + shade}, ${44 + shade})`;
    ctx.fillRect(0, y, size, plankH - 1.5);

    // Soft organic wood grain streaks.
    ctx.strokeStyle = 'rgba(42, 20, 6, 0.18)';
    ctx.lineWidth = 1.4;
    for (let g = 0; g < 6; g++) {
      const gy = y + 4 + g * 4.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.33, gy + (g % 2 ? 2 : -2), size * 0.66, gy - (g % 2 ? 2 : -2), size, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(35, 16, 6, 0.45)';
    ctx.fillRect(0, y + plankH - 1.5, size, 1.5);
  }
  return toTexture(c, { repeat: [2, 2], srgb: true });
}

/** Glossy iced Gingerbread Santa Cookie painted in high detail (reference homage!). */
function makeCookieTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Toasted gingerbread cookie silhouette with warm golden-brown bake gradient.
  const cx = 128;
  const grad = ctx.createRadialGradient(cx, 120, 18, cx, 130, 118);
  grad.addColorStop(0, '#d98a42');
  grad.addColorStop(1, '#9c541f');
  ctx.fillStyle = grad;

  // Rounded gingerbread figure (hat, head, arms, torso, boots)
  const drawBody = (expand = 0) => {
    ctx.beginPath();
    ctx.moveTo(cx, 14 - expand);
    ctx.quadraticCurveTo(cx + 34 + expand, 48, cx + 38 + expand, 88);
    ctx.quadraticCurveTo(cx + 88 + expand, 86, cx + 98 + expand, 114);
    ctx.quadraticCurveTo(cx + 98 + expand, 142, cx + 56 + expand, 146);
    ctx.lineTo(cx + 66 + expand, 214 + expand);
    ctx.quadraticCurveTo(cx + 62 + expand, 244 + expand, cx + 22, 242 + expand);
    ctx.quadraticCurveTo(cx, 232, cx - 22, 242 + expand);
    ctx.quadraticCurveTo(cx - 62 - expand, 244 + expand, cx - 66 - expand, 214 + expand);
    ctx.lineTo(cx - 56 - expand, 146);
    ctx.quadraticCurveTo(cx - 98 - expand, 142, cx - 98 - expand, 114);
    ctx.quadraticCurveTo(cx - 88 - expand, 86, cx - 38 - expand, 88);
    ctx.quadraticCurveTo(cx - 34 - expand, 48, cx, 14 - expand);
    ctx.closePath();
  };
  drawBody(4);
  ctx.fill();

  // Crisp bright red Santa suit & hat frosting.
  ctx.fillStyle = '#e52521';
  // Suit
  ctx.beginPath();
  ctx.roundRect(cx - 52, 128, 104, 72, 24);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(cx - 88, 102, 176, 36, 18);
  ctx.fill();
  // Pointed Santa hat
  ctx.beginPath();
  ctx.moveTo(cx, 24);
  ctx.lineTo(cx + 32, 76);
  ctx.lineTo(cx - 32, 76);
  ctx.closePath();
  ctx.fill();

  // Glossy black chocolate boots
  ctx.fillStyle = '#2e221f';
  ctx.beginPath();
  ctx.ellipse(cx - 36, 224, 24, 14, -0.1, 0, Math.PI * 2);
  ctx.ellipse(cx + 36, 224, 24, 14, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Rosy pink icing face
  ctx.fillStyle = '#ffb7c5';
  ctx.beginPath();
  ctx.ellipse(cx, 104, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy white sugar-glaze hat trim, pom-pom, cuffs, coat hem, and beard!
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, 24, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(cx - 36, 68, 72, 16, 8);
  ctx.fill();
  // Cuffs & coat trim
  ctx.beginPath();
  ctx.roundRect(cx - 86, 106, 14, 28, 7);
  ctx.roundRect(cx + 72, 106, 14, 28, 7);
  ctx.roundRect(cx - 56, 186, 112, 16, 8);
  ctx.fill();
  // Fluffy scalloped beard
  ctx.beginPath();
  ctx.arc(cx, 140, 34, 0, Math.PI * 2);
  ctx.arc(cx - 20, 134, 20, 0, Math.PI * 2);
  ctx.arc(cx + 20, 134, 20, 0, Math.PI * 2);
  ctx.fill();
  // Buttons
  ctx.beginPath();
  ctx.arc(cx, 178, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Cute surprised eyes + big shiny red cherry nose!
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - 12, 98, 9, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 12, 98, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f1614';
  ctx.beginPath();
  ctx.arc(cx - 11, 99, 4.5, 0, Math.PI * 2);
  ctx.arc(cx + 11, 99, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 13, 96, 2, 0, Math.PI * 2);
  ctx.arc(cx + 9, 96, 2, 0, Math.PI * 2);
  ctx.fill();

  // Shiny red button nose
  const noseG = ctx.createRadialGradient(cx - 3, 109, 2, cx, 112, 11);
  noseG.addColorStop(0, '#ff8a80');
  noseG.addColorStop(0.5, '#ef2323');
  noseG.addColorStop(1, '#a00d0d');
  ctx.fillStyle = noseG;
  ctx.beginPath();
  ctx.arc(cx, 112, 10, 0, Math.PI * 2);
  ctx.fill();

  // Tiny surprised 'o' mouth
  ctx.fillStyle = '#5d241b';
  ctx.beginPath();
  ctx.arc(cx, 127, 4, 0, Math.PI * 2);
  ctx.fill();

  return toTexture(c, { repeat: [1, 1], srgb: true });
}

/** Soft circular bokeh halo sprite for fairy lights, snow sparkles & hint glows. */
function makeBokehTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.32, 'rgba(255, 250, 224, 0.72)');
  g.addColorStop(0.68, 'rgba(255, 225, 145, 0.22)');
  g.addColorStop(1, 'rgba(255, 225, 145, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return toTexture(c, { repeat: [1, 1], srgb: true });
}

/** Crisp wrapped gift box texture with metallic ribbon & optional symbol/badge. */
export function makeGiftTexture({ color = '#dc2626', accent = '#fde047', symbol = '', badge = '' } = {}) {
  const size = 160;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);

  // Subtle festive diagonal shimmer stripes.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 10;
  for (let i = -size; i < size * 2; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Glossy ribbon cross.
  ctx.fillStyle = accent;
  ctx.fillRect(size * 0.41, 0, size * 0.18, size);
  ctx.fillRect(0, size * 0.41, size, size * 0.18);

  // Crisp gold highlight lines along the ribbon.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(size * 0.41, 0, size * 0.18, size);
  ctx.strokeRect(0, size * 0.41, size, size * 0.18);

  // Center emblem / badge (colorblind-safe symbol or weight/fragile/bell marker).
  const label = badge || symbol;
  if (label) {
    ctx.fillStyle = 'rgba(20, 14, 10, 0.72)';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#fff9e6';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(label), size / 2, size / 2 + 2);
  }

  return toTexture(c, { repeat: [1, 1], srgb: true });
}

/** Knitted Christmas stocking texture combining color + pattern + high-contrast symbol. */
export function makeStockingTexture({ color = '#dc2626', accent = '#fde047', symbol = '⭐', pattern = 'stripes' } = {}) {
  const size = 192;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.35;
  if (pattern === 'stripes') {
    for (let y = 16; y < size; y += 28) ctx.fillRect(0, y, size, 9);
  } else if (pattern === 'dots') {
    for (let y = 20; y < size; y += 34) {
      for (let x = 20; x < size; x += 34) {
        ctx.beginPath();
        ctx.arc(x + ((y / 34) % 2) * 16, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'zigzag') {
    ctx.lineWidth = 6;
    for (let y = 22; y < size; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 24) {
        const py = y + ((x / 24) % 2 ? 10 : -10);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  } else if (pattern === 'plaid') {
    for (let i = 0; i < size; i += 32) {
      ctx.fillRect(i, 0, 8, size);
      ctx.fillRect(0, i, size, 8);
    }
  } else {
    ctx.lineWidth = 5;
    for (let y = 32; y < size; y += 48) {
      for (let x = 32; x < size; x += 48) {
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 1.5);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Center knitted medallion with unmistakable symbol.
  ctx.fillStyle = 'rgba(255, 250, 236, 0.94)';
  ctx.beginPath();
  ctx.arc(size / 2, size * 0.56, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#1e1b18';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, size / 2, size * 0.56 + 2);

  return toTexture(c, { repeat: [1, 1], srgb: true });
}

/** Floating badge sprite (symbol, hook number, or weight) for crisp mobile readability. */
export function makeBadgeTexture(text, { bg = '#153b2c', border = '#fde047', fg = '#fff9e6' } = {}) {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text), 64, 67);

  return toTexture(c, { repeat: [1, 1], srgb: true });
}

export function createTextureBank() {
  const fur = makeFurTextures();
  return {
    furMap: fur.map,
    furBump: fur.bumpMap,
    wallpaper: makeWallpaperTexture(),
    curtain: makeCurtainTexture(),
    woodWarm: makeWoodTexture('warm'),
    woodDark: makeWoodTexture('dark'),
    cookie: makeCookieTexture(),
    bokeh: makeBokehTexture(),
  };
}
