// Bundles src/main.js and embeds both the pre-rendered WebP CGI art pack and
// the natural neural AAC voice sprites (PT-BR & EN) inline so dist/index.html
// remains a single self-contained offline HTML file.

import fs from 'node:fs';
import path from 'node:path';
import { build } from 'slopkit/build';

const root = import.meta.dirname;
const assetsDir = path.join(root, 'assets');
const assetMap = {};
const voiceData = {};

for (const file of fs.readdirSync(assetsDir).sort()) {
  const full = path.join(assetsDir, file);
  if (file.endsWith('.webp')) {
    const key = file.replace(/\.webp$/, '');
    assetMap[key] = `data:image/webp;base64,${fs.readFileSync(full).toString('base64')}`;
  } else if (file === 'voice_pt.m4a' || file === 'voice_en.m4a') {
    const lang = file === 'voice_pt.m4a' ? 'pt' : 'en';
    voiceData[lang] = `data:audio/mp4;base64,${fs.readFileSync(full).toString('base64')}`;
  }
}

const manifestPath = path.join(assetsDir, 'voice_manifest.json');
const voiceManifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  : {};

await build({
  root,
  replace: {
    '/*__ASSETS__*/':
      `window.__ASSETS=${JSON.stringify(assetMap)};` +
      `window.__VOICE_DATA=${JSON.stringify(voiceData)};` +
      `window.__VOICE_MANIFEST=${JSON.stringify(voiceManifest)};`,
  },
});
