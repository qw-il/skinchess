# SkinChess

A browser extension that re-skins the **chess.com** board with faceted stone themes in metal frames, and adds animations: move effects, capture effects and game-over celebrations.

**Pieces** keep chess.com's own artwork (Neo or whichever set you picked there) but, with *Match pieces to theme* on, are recoloured to suit the board: an SVG gradient-map filter maps each piece's shading onto the theme's tones (ivory whites, black pieces in the theme's dark stone with metal highlights) and adds a thin rim (dark on white pieces, the frame metal on black pieces) so they stay easy to read on both square colours. Turn it off to see chess.com's original colours.

The boards are original vector art, generated as SVG at runtime.

## Features

**Grandmaster Collection (6 themes):** luxury-material boards with ornamental frames drawn just outside the board edge.

| Theme | Light squares | Dark squares | Frame |
|---|---|---|---|
| Malachite & Calacatta | white marble, gold and grey veins | banded malachite, gold engraving with star | walnut with gold inlay |
| Celestial Lapis & Pearl | mother-of-pearl shimmer | lapis with gold flecks, constellations and stars, plus orbit rings | navy with gold lines and star corners |
| Black Lacquer & Gold | cream, some with seigaiha waves | black lacquer with kintsugi gold seams | black with gold corner brackets |
| Burl Wood & Brass | amber burl | rosewood marquetry with brass X inlay | dark wood with brass corner plates |
| Blush Alabaster & Rose Gold | blush marble | charcoal with rose-gold X and diamond, plus a large geometric overlay | blush marble with rose-gold lines |
| Art Deco Noir & Champagne | champagne | black with gold sunburst fans and chevrons | black with stepped gold deco corners |

**Faceted Stone (9 themes)**, all sharing one recipe: pale light squares, darker stone squares engraved with a facet pattern (facet, diamond or star), and a metal frame whose colour also tints the move highlights, coordinates and effects.

| Theme | Stone | Frame | Engraving |
|---|---|---|---|
| Slate & Gold | slate grey | gold | facet |
| Onyx & Rose Gold | warm onyx | rose gold | diamond |
| Jade & Brass | jade green | brass | facet |
| Midnight & Silver | navy | silver | star |
| Lagoon & Gold | deep teal | gold | diamond |
| Sandstone & Bronze | sandstone | bronze | diamond |
| Amethyst & Platinum | violet | platinum | star |
| Obsidian & Copper | near-black | copper | facet |
| Ivory & Champagne | taupe | champagne | facet |

The frame can be switched off, and highlights can follow the frame colour or use chess.com's default.

**Animations** are drawn in the current theme's own colours (its stone, metal and accents), so gold-framed boards spark gold, copper ones copper, and so on.

Each effect defaults to **Match theme**, which plays the theme's signature animation:

| Theme | Move | Capture | Game over |
|---|---|---|---|
| Malachite & Calacatta | Facet glint | Gem burst (green gems, gold edges) | Gem rain |
| Celestial Lapis & Pearl | Constellation | Supernova (stars joined into a constellation) | Shooting stars |
| Black Lacquer & Gold | Gold leaf | Kintsugi (gold seams crack out from the square) | Gold leaf rain |
| Burl Wood & Brass | Dust landing | Wood splinters + brass sparks | Fireworks |
| Blush Alabaster & Rose Gold | Petals | Petal burst | Petal shower |
| Art Deco Noir & Champagne | Deco rays | Sunburst | Champagne bubbles |
| Faceted Stone themes | Facet glint (or a close variant) | Stone shatter in the board's stone + metal | varies per theme |

Any effect can also be picked by hand:

| Event | Options |
|---|---|
| Move | Ripple, Sparkle burst, Comet trail, Dust landing, Facet glint, Constellation, Gold leaf, Petals, Deco rays, plus an optional landing "bounce" on the moved piece |
| Capture | Explosion, Shatter, Lightning strike, Vortex, Stone shatter, Gem burst, Supernova, Kintsugi cracks, Wood splinters, Petal burst, Sunburst |
| Game over | Confetti, Fireworks, Gem rain, Shooting stars, Gold leaf rain, Petal shower, Champagne |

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
src/core/boards.js       Faceted Stone themes, engraving patterns, board SVG, effect palettes
                         and each theme's signature effects
src/core/collection.js   Grandmaster Collection: material textures, inlays and ornamental frames
src/core/styles.js       builds the CSS that overrides chess.com's board background, highlights and coordinates
src/core/watcher.js      MutationObserver on <wc-chess-board>; diffs `.piece.wX.square-FR`
                         classes into move events (handles captures, castling, en passant,
                         promotion, takebacks)
src/core/effects.js      canvas particle engine; positions are in board-square units,
                         so effects follow the board on scroll/resize
src/core/runtime.js      glue: style injection, board discovery, effects, game-over detection
src/core/mockboard.js    chess.com-shaped mini board for the popup preview (symbol stand-in pieces)
src/content/content.js   content-script entry
popup/                   settings UI
```

The skin is a pure CSS override (`!important` background image), so chess.com's own drag-and-drop, premoves and animations keep working. Effects are drawn on a single click-through `<canvas>` overlay that runs only while particles are alive.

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
The Grandmaster frames are drawn in a `::after` layer that extends about 3% beyond the board; if chess.com clips the area around the board, part of the frame may be hidden.
chess.com changes its markup from time to time. The extension targets the current `wc-chess-board` / `.piece` / `square-XY` structure. Game-over detection looks for chess.com's game-over modal and is best-effort.

## Disclaimer
SkinChess is an independent project. It is not affiliated with or endorsed by Chess.com or chessskins.com.
