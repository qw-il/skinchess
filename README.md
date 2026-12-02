# SkinChess

A browser extension that re-skins **chess.com** with custom piece sets and board themes, and adds animations: move effects, capture effects and game-over celebrations.

All artwork is original and generated procedurally as SVG at runtime, so the extension ships no image assets apart from its icon. Pieces share a modern, curved silhouette with studio lighting (top-down sheen, specular highlight, soft contact shadow) and differ only in material.

## Features

**Piece sets (11):** Studio Matte, Aurora Pastel, Pixel Classic, Pixel Gold & Indigo, Ivory & Ebony, Neon Arcade, Royal Gold, Crystal Glass, Frost & Magma, Emerald & Ruby, Flat Minimal
**Piece aura:** none, drop shadow, glow, pulsing glow

**Board themes (12):** Walnut, Pixel Slate, Maple, Marble, Obsidian, Ocean, Forest, Sakura, Midnight, Glacier, Neon Grid, plus a **Custom** theme with your own colours.
Coordinates and move highlights recolour to match the theme.

**Animations**
| Event | Options |
|---|---|
| Move | Ripple, Sparkle burst, Comet trail, Dust landing, plus an optional landing "bounce" on the moved piece |
| Capture | Explosion, Shatter, Lightning strike, Vortex |
| Game over | Confetti, Fireworks |

An intensity slider scales particle counts from 25% to 200%.

**Popup:** a live preview board with a "Play demo" button, so you can try every skin and effect without opening a game. Changes apply instantly to any open chess.com tab.

## Install (developer mode)

**Chrome / Edge / Brave**
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Open chess.com and click the SkinChess toolbar icon.

**Firefox (121+)**
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and pick `manifest.json`.

Chrome shows a harmless "Unrecognized manifest key `browser_specific_settings`" warning. That key is for Firefox.

## How it works

```
manifest.json            MV3 manifest; the content script runs on chess.com at document_start
src/core/settings.js     defaults + chrome.storage.sync helpers
src/core/pieces.js       piece silhouettes (45×45 SVG) × material styles → SVG per piece
src/core/pixelpieces.js  pixel-art sprites: hand-drawn masks → auto shading, outline, sticker border, shadow
src/core/boards.js       8×8 SVG boards with feTurbulence textures (wood, marble, ice, grid…)
src/core/styles.js       builds the CSS that overrides chess.com's .piece.wp / board backgrounds
src/core/watcher.js      MutationObserver on <wc-chess-board>; diffs `.piece.wX.square-FR`
                         classes into move events (handles captures, castling, en passant,
                         promotion, takebacks)
src/core/effects.js      canvas particle engine; positions are in board-square units,
                         so effects follow the board on scroll/resize
src/core/runtime.js      glue: style injection, board discovery, effects, game-over detection
src/core/mockboard.js    chess.com-shaped mini board used by the popup preview
src/content/content.js   content-script entry
popup/                   settings UI
```

The skins are pure CSS overrides (`!important` background images), so chess.com's own drag-and-drop, premoves and animations keep working. Effects are drawn on a single click-through `<canvas>` overlay that runs only while particles are alive.

## Development

```bash
node dev/test-diff.js                    # move-detection unit tests
NODE_PATH=$(npm root -g) node dev/e2e.js # loads the unpacked extension in Chromium, serves
                                         # dev/chesscom-mock.html at a chess.com URL, plays
                                         # moves and writes screenshots to dev/shots/
NODE_PATH=$(npm root -g) node scripts/build-icons.js  # regenerate icons from SVG
./scripts/package.sh                     # zip for store upload → dist/
```

The dev scripts need Playwright with Chromium installed.

### Caveats
chess.com changes its markup from time to time. The extension targets the current `wc-chess-board` / `.piece` / `square-XY` structure. Game-over detection looks for chess.com's game-over modal and is best-effort.

## Disclaimer
SkinChess is an independent project. It is not affiliated with or endorsed by Chess.com or chessskins.com.
