// Decodes the embedded single-file WebP CGI art pack into ready-to-draw Image objects.
// Safe under Node headless tests where window.__ASSETS is absent.

export const ASSET_KEYS = [
  'bg_crumpit', 'bg_parlor', 'bg_tree', 'bg_fireplace',
  'grinch_scheming', 'grinch_cookie', 'grinch_happy', 'grinch_heart',
  'max_sit', 'max_jump',
  'prop_cookie', 'prop_hat', 'prop_lantern', 'prop_antler',
  'prop_star', 'prop_bauble', 'prop_cane', 'prop_gift_red',
  'prop_gift_green', 'prop_gift_crystal', 'prop_cupcake', 'prop_pudding',
  'prop_roast', 'prop_slipper', 'prop_sock', 'prop_pine',
  'stocking_R', 'stocking_Y', 'stocking_B', 'stocking_G', 'stocking_P',
];

export function loadAssets() {
  const raw = (typeof window !== 'undefined' && window.__ASSETS) || {};
  const images = {};
  const promises = [];

  for (const key of ASSET_KEYS) {
    const src = raw[key];
    if (!src || typeof Image === 'undefined') {
      images[key] = null;
      continue;
    }
    const img = new Image();
    img.decoding = 'async';
    images[key] = img;
    promises.push(
      new Promise((resolve) => {
        img.onload = () => resolve(key);
        img.onerror = () => resolve(key);
        img.src = src;
      })
    );
  }

  return {
    images,
    ready: Promise.all(promises),
    get(key) {
      const im = images[key];
      return im && im.complete && im.naturalWidth > 0 ? im : null;
    },
  };
}
