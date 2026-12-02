/* SkinChess — original pixel-art piece sprites.
 * Sprites are hand-authored silhouette masks ('#' body, 'd' engraved detail). Shading, the dark
 * outline, the white "sticker" border and the drop shadow are all generated from the mask,
 * using a 5-step colour ramp per side (0 = highlight … 4 = deepest shade). */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  const SPRITES = {
    p: [
      '......####......',
      '.....######.....',
      '....########....',
      '....########....',
      '.....######.....',
      '......####......',
      '....########....',
      '......####......',
      '......####......',
      '.....######.....',
      '....########....',
      '...##########...',
      '..############..',
      '..############..',
    ],
    b: [
      '.......##.......',
      '......####......',
      '.....######.....',
      '....###d####....',
      '....##d#####....',
      '....#d######....',
      '.....######.....',
      '......####......',
      '....########....',
      '......####......',
      '......####......',
      '......####......',
      '.....######.....',
      '....########....',
      '...##########...',
      '..############..',
      '..############..',
    ],
    n: [
      '........##.##...',
      '.......#######..',
      '......#########.',
      '.....###d######.',
      '....###########.',
      '...############.',
      '..#############.',
      '..d###########..',
      '..####...######.',
      '...##....######.',
      '........######..',
      '.......#######..',
      '......########..',
      '.....#########..',
      '....##########..',
      '...##########...',
      '..############..',
      '..############..',
    ],
    r: [
      '..###.####.###..',
      '..############..',
      '..############..',
      '...dddddddddd...',
      '....########....',
      '....########....',
      '....########....',
      '....########....',
      '....########....',
      '....########....',
      '...##########...',
      '..############..',
      '..############..',
      '.##############.',
      '.##############.',
    ],
    q: [
      '.#...#.##.#...#.',
      '.##..######..##.',
      '..############..',
      '...##########...',
      '...##########...',
      '....dddddddd....',
      '.....######.....',
      '...##########...',
      '......####......',
      '......####......',
      '......####......',
      '.....######.....',
      '.....######.....',
      '....########....',
      '...##########...',
      '..############..',
      '..############..',
    ],
    k: [
      '.......##.......',
      '.....######.....',
      '.......##.......',
      '....###..###....',
      '...##########...',
      '...##########...',
      '....########....',
      '.....dddddd.....',
      '...##########...',
      '......####......',
      '......####......',
      '......####......',
      '.....######.....',
      '.....######.....',
      '....########....',
      '...##########...',
      '..############..',
      '..############..',
    ],
  };

  const W = 16;
  const VIEW = 22; // sprite (16 wide) + outline + sticker + shadow, tightly framed
  const OX = (VIEW - W) / 2;

  function shadeIndex(mask, x, y) {
    const row = mask[y];
    let l = 0;
    let r = W - 1;
    while (l < W && row[l] === '.') l++;
    while (r >= 0 && row[r] === '.') r--;
    const t = r > l ? (x - l) / (r - l) : 0.3;
    let i = t <= 0.12 ? 2 : t <= 0.42 ? 1 : t <= 0.7 ? 2 : t <= 0.9 ? 3 : 4;
    const empty = (xx, yy) => yy < 0 || yy >= mask.length || xx < 0 || xx >= W || mask[yy][xx] === '.';
    if (empty(x, y - 1)) i = Math.max(0, i - 1); // lit from above
    if (empty(x, y + 1)) i = Math.min(4, i + 1); // underside in shadow
    if (empty(x, y - 1) && t > 0.12 && t <= 0.42) i = 0; // specular glint
    return i;
  }

  /** Build the full colour grid (VIEW x VIEW) for a sprite. */
  function rasterize(mask, pal) {
    const H = mask.length;
    const OY = VIEW - 3 - H; // bottom rows: outline, sticker, shadow
    const grid = Array.from({ length: VIEW }, () => new Array(VIEW).fill(null));
    const body = (gx, gy) => {
      const x = gx - OX;
      const y = gy - OY;
      return y >= 0 && y < H && x >= 0 && x < W && mask[y][x] !== '.';
    };
    const n4 = (f, x, y) => f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1);
    const n8 = (f, x, y) => n4(f, x, y) || f(x - 1, y - 1) || f(x + 1, y - 1) || f(x - 1, y + 1) || f(x + 1, y + 1);
    const outline = (x, y) => !body(x, y) && n8(body, x, y);
    const filled = (x, y) => body(x, y) || outline(x, y);
    const sticker = (x, y) => !filled(x, y) && n4(filled, x, y);
    const solid = (x, y) => filled(x, y) || sticker(x, y);
    for (let y = 0; y < VIEW; y++)
      for (let x = 0; x < VIEW; x++) {
        if (body(x, y)) {
          const ch = mask[y - OY][x - OX];
          grid[y][x] = ch === 'd' ? pal.ramp[4] : pal.ramp[shadeIndex(mask, x - OX, y - OY)];
        } else if (outline(x, y)) grid[y][x] = pal.outline;
        else if (sticker(x, y)) grid[y][x] = pal.sticker;
        else if (solid(x - 1, y - 1) || solid(x, y - 1)) grid[y][x] = pal.shadow; // drop shadow, down-right
      }
    return grid;
  }

  function toSVG(grid) {
    // Merge horizontal runs of the same colour into single rects.
    let rects = '';
    for (let y = 0; y < VIEW; y++) {
      let x = 0;
      while (x < VIEW) {
        const c = grid[y][x];
        if (!c) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < VIEW && grid[y][x + w] === c) w++;
        rects += `<rect x="${x}" y="${y}" width="${w}" height="1.02" fill="${c}"/>`;
        x += w;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" shape-rendering="crispEdges">${rects}</svg>`;
  }

  const cache = new Map();
  SC.pixelPieceSVG = function (setId, pal, type) {
    const key = setId + JSON.stringify(pal) + type;
    if (!cache.has(key)) cache.set(key, toSVG(rasterize(SPRITES[type] || SPRITES.p, pal)));
    return cache.get(key);
  };
})(typeof window !== 'undefined' ? window : globalThis);
