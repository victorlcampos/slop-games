# 🎄 The Grinch's Grand Plan (`plano-do-grinch`)

A 3D holiday storybook puzzle adventure inspired by *The Grinch*, built as a single offline HTML file with Three.js, procedural PBR textures, Web Audio foley, and bilingual rhyming narration in English and Brazilian Portuguese.

## Pedagogical Design (3 Developmental Tiers)

All three modes experience the full 6-chapter rhyming story (from packing the sled on Mount Crumpit to the Grinch's heart growing three sizes), while each chapter adapts its cognitive operation to the player's developmental stage:

| Room | 🧸 Ages 3–4 (Little Ones) | 🧭 Age 10 (Adventurers) | 🎩 Adults (Masters) |
| :--- | :--- | :--- | :--- |
| **1. Mount Crumpit Cave** | Match 3 bright gear silhouettes into the sled (no rotation) | 4×4 polyomino sled packing around a fixed bolt (90° rotation) | 4×5 polyomino packing with equal Left/Right weight balance |
| **2. The Cookie Kitchen** | Tap the 3 Santa cookies (voice counts 1–2–3!) ignoring silly slippers/socks | 5×5 waxed-floor ice-slider collecting 3 cookies to the chimney | 6×6 ice-slider with one-way creaky floorboards that pop into walls |
| **3. The Tree of Lights** | Sort glowing bulbs across 3 color + symbol rounds | 7-bulb soft Lights-Out circuit with visible golden wires | 11-bulb asymmetric Lights-Out with a glowing Master Wire |
| **4. The Fireplace Stockings** | Match stocking pairs, then finish an `ABAB` visual pattern | Visual deduction for 4 stockings with live ✅ iconic clues | 5-stocking Zebra logic puzzle with a guaranteed unique solution |
| **5. The Pile of Presents** | Match 4 geometric gift shapes into the velvet sack | 4×5 gift packing keeping the 💎 Fragile gift on the outer edge | 5×5 gift packing keeping all 3 🔔 Jingle-Bell gifts separated |
| **6. The Feast and the Star** | Pick dishes from smallest to biggest, then tap the Golden Star | 6×6 cooperative ice-slider using Max as a living bumper | 7×7 cooperative Grinch + Max + brake rugs + 3 dishes to unlock the Star |

### Preschool Accessibility & Voice Narration
- **Zero reading required in 3–4 mode**: color is always paired with distinct symbols/shapes, touch hitboxes are inflated 1.35×, there is no timer or failure screen, and gentle golden visual hints automatically pulse after 6 seconds of hesitation.
- **Spoken Bilingual Rhymes**: Every story beat, reaction, and counting moment uses native Dr. Seuss-style verse in both English and Portuguese, spoken aloud offline via the Web Speech API (calibrated slower & warmer for ages 3–4) alongside animated Grinch lip-sync and a large 🔊 replay button.

## Controls
- **Touch / Mouse**: Tap pieces, slots, bulbs, or stockings directly; drag to place or swipe to slide across waxed floors.
- **Buttons**: `↻ Rotate 90°`, `↩️ Undo`, `🔄 Reset`, `💡 Max's Hint`, `🔊 Hear rhyme again`, and `🇧🇷/🇺🇸` live language switch.
- **Desktop Keyboard**: Arrow keys / `WASD` slide on ice-slider floors, `R` rotates selected polyominoes, `Z` undoes.

## 2.5D CGI & 60 FPS Mobile Architecture
- Pre-rendered feature-film CGI backdrops (Mount Crumpit vista, Whoville crimson parlor, focal Christmas tree, fireplace mantel), expressive character cutouts (Grinch & Max), glossy holiday toy props, and colorblind-safe knitted stockings packed as compact WebP sprites inline inside a single self-contained offline HTML file (`renderedAssets: true` in `game.json`, zero external libraries).
- Real-time Canvas2D cinema compositor with flickering fireplace light wash, twinkling bokeh garlands, multi-depth snowfall, golden fairy-dust drag trails, celebration confetti bursts, adaptive DPR performance guard, and native portrait + landscape framing locked at ≥ 60 FPS on mobile.
