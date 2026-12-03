/* SkinChess — faceted stone boards with metal frames.
 * Every theme shares one recipe: pale light squares, darker stone squares engraved with a facet
 * pattern, a soft top-down sheen, and a metal frame whose colour also drives the move
 * highlights and coordinates. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // dark: [top-left, bottom-right] gradient. pattern: engraving on the dark squares.
  const THEMES = {
    slate: {
      name: 'Slate & Gold', light: '#eef0ef', dark: ['#7b8388', '#636a6f'], pattern: 'facet',
      frame: '#b9ad86', frameDark: '#8d8468',
      highlight: 'rgba(230,196,112,0.42)', highlightEdge: 'rgba(233,203,128,0.95)',
      coordOnLight: '#8f8566', coordOnDark: '#efe6c6', accent: { w: '#f1dca0', b: '#8fe0b8' },
    },
    onyx: {
      name: 'Onyx & Rose Gold', light: '#f3eeec', dark: ['#5a5457', '#3f3a3d'], pattern: 'diamond',
      frame: '#d4a593', frameDark: '#94695c',
      highlight: 'rgba(214,150,130,0.42)', highlightEdge: 'rgba(226,170,150,0.95)',
      coordOnLight: '#9a7266', coordOnDark: '#f2dcd3', accent: { w: '#f6cdbd', b: '#eaa6c2' },
    },
    jade: {
      name: 'Jade & Brass', light: '#eef3ee', dark: ['#6c8c7c', '#55725f'], pattern: 'facet',
      frame: '#c4a862', frameDark: '#7f6b3c',
      highlight: 'rgba(214,184,96,0.42)', highlightEdge: 'rgba(222,194,110,0.95)',
      coordOnLight: '#8c7a48', coordOnDark: '#efe5c2', accent: { w: '#f0d98c', b: '#9ff0c8' },
    },
    midnight: {
      name: 'Midnight & Silver', light: '#e9edf3', dark: ['#4a5872', '#36415a'], pattern: 'star',
      frame: '#cdd2da', frameDark: '#7c8494',
      highlight: 'rgba(150,185,235,0.42)', highlightEdge: 'rgba(190,210,240,0.95)',
      coordOnLight: '#6c7790', coordOnDark: '#e3e9f5', accent: { w: '#e6eefc', b: '#9cc0ff' },
    },
    lagoon: {
      name: 'Lagoon & Gold', light: '#edf4f4', dark: ['#4f8188', '#3a636a'], pattern: 'diamond',
      frame: '#c9b27a', frameDark: '#8a7547',
      highlight: 'rgba(226,192,110,0.42)', highlightEdge: 'rgba(232,202,126,0.95)',
      coordOnLight: '#7f7350', coordOnDark: '#f0e7c8', accent: { w: '#f3dea0', b: '#8fe8e0' },
    },
    sandstone: {
      name: 'Sandstone & Bronze', light: '#f5efe4', dark: ['#a68d6d', '#8a7254'], pattern: 'diamond',
      frame: '#bf8d5e', frameDark: '#6f4f33',
      highlight: 'rgba(205,140,80,0.42)', highlightEdge: 'rgba(214,156,96,0.95)',
      coordOnLight: '#8f6a48', coordOnDark: '#f6e8d2', accent: { w: '#ffd29a', b: '#ffb37a' },
    },
    amethyst: {
      name: 'Amethyst & Platinum', light: '#f1eef5', dark: ['#7a6d9e', '#5c507e'], pattern: 'star',
      frame: '#d9d7e0', frameDark: '#8d899b',
      highlight: 'rgba(180,160,230,0.42)', highlightEdge: 'rgba(205,190,245,0.95)',
      coordOnLight: '#75699a', coordOnDark: '#ece6fa', accent: { w: '#efe8ff', b: '#c7a8ff' },
    },
    obsidian: {
      name: 'Obsidian & Copper', light: '#dcd8d3', dark: ['#3d4045', '#26292d'], pattern: 'facet',
      frame: '#c47f52', frameDark: '#7a4a2d',
      highlight: 'rgba(200,120,70,0.42)', highlightEdge: 'rgba(214,140,90,0.95)',
      coordOnLight: '#7f5b43', coordOnDark: '#e8cdb9', accent: { w: '#ffc596', b: '#ff9a5c' },
    },
    ivory: {
      name: 'Ivory & Champagne', light: '#faf8f3', dark: ['#b6ad9a', '#9a917e'], pattern: 'facet',
      frame: '#d8c79a', frameDark: '#a69466',
      highlight: 'rgba(220,196,128,0.45)', highlightEdge: 'rgba(214,186,110,0.95)',
      coordOnLight: '#8f8461', coordOnDark: '#fbf5e3', accent: { w: '#fff0c2', b: '#e9d29a' },
    },
  };

  // Engraving per dark square at (x, y), 100x100 units.
  const PATTERNS = {
    // Diagonals + diamond through the edge midpoints + centre cross.
    facet: (x, y) =>
      `M${x} ${y}L${x + 100} ${y + 100}M${x + 100} ${y}L${x} ${y + 100}` +
      `M${x + 50} ${y}L${x + 100} ${y + 50}L${x + 50} ${y + 100}L${x} ${y + 50}Z` +
      `M${x + 50} ${y}V${y + 100}M${x} ${y + 50}H${x + 100}`,
    // Diagonals + nested diamonds, like a cut table stone.
    diamond: (x, y) =>
      `M${x} ${y}L${x + 100} ${y + 100}M${x + 100} ${y}L${x} ${y + 100}` +
      `M${x + 50} ${y}L${x + 100} ${y + 50}L${x + 50} ${y + 100}L${x} ${y + 50}Z` +
      `M${x + 50} ${y + 25}L${x + 75} ${y + 50}L${x + 50} ${y + 75}L${x + 25} ${y + 50}Z`,
    // Eight-point star: rays from the centre to corners and edge midpoints, plus an inner square.
    star: (x, y) =>
      `M${x} ${y}L${x + 100} ${y + 100}M${x + 100} ${y}L${x} ${y + 100}` +
      `M${x + 50} ${y}V${y + 100}M${x} ${y + 50}H${x + 100}` +
      `M${x + 30} ${y + 30}H${x + 70}V${y + 70}H${x + 30}Z`,
  };

  function theme(id) {
    return (SC.COLLECTION_THEMES || {})[id] || THEMES[id] || THEMES.slate;
  }

  const cache = new Map();
  function boardSVG(id) {
    const t = theme(id);
    if (t.render) {
      if (!cache.has(id)) cache.set(id, t.render());
      return cache.get(id);
    }
    const engrave = PATTERNS[t.pattern] || PATTERNS.facet;
    let dark = '';
    let lines = '';
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 0) continue;
        dark += `M${c * 100} ${r * 100}h100v100h-100z`;
        lines += engrave(c * 100, r * 100);
      }
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="none">' +
      '<defs><linearGradient id="sh" x1="0" y1="0" x2="0.4" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity="0.08"/></linearGradient>' +
      `<linearGradient id="dk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.dark[0]}"/><stop offset="1" stop-color="${t.dark[1]}"/></linearGradient></defs>` +
      `<rect width="800" height="800" fill="${t.light}"/>` +
      `<path d="${dark}" fill="url(#dk)"/>` +
      `<path d="${lines}" stroke="#ffffff" stroke-opacity="0.13" stroke-width="2" fill="none"/>` +
      '<rect width="800" height="800" fill="url(#sh)"/>' +
      '</svg>'
    );
  }

  // ---- Effect palettes + signature effects -----------------------------------
  function hex(c) {
    const m = /^#?([0-9a-f]{6})$/i.exec(c);
    const v = m ? parseInt(m[1], 16) : 0xffffff;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  // Mix two hex colours (t = 0 -> a, 1 -> b); returns '#rrggbb'.
  function mix(a, b, t) {
    const A = hex(a);
    const B = hex(b);
    return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join('');
  }
  function rgba(c, a) {
    return `rgba(${hex(c).join(',')},${a})`;
  }

  // Every effect draws from these colours, derived from the theme's stone + metal (themes can override parts via `fx`).
  const palCache = new Map();
  function palette(id) {
    const t = theme(id);
    const key = t.name;
    if (palCache.has(key)) return palCache.get(key);
    const metal = t.frame;
    const metalHi = mix(metal, '#ffffff', 0.55);
    const stone = [t.dark[0], t.dark[1]];
    const p = Object.assign(
      {
        metal,
        metalHi,
        metalDeep: t.frameDark,
        light: t.light,
        stone,
        accent: t.accent,
        spark: [metalHi, metal, t.accent.w, mix(metal, '#ffffff', 0.85)],
        confetti: [metal, metalHi, t.accent.w, t.accent.b, t.light, mix(stone[0], '#ffffff', 0.15)],
        fireworks: [t.accent.w, t.accent.b, metal, metalHi],
        smoke: rgba(mix(stone[1], '#000000', 0.2), 0.5),
        dust: mix(t.light, metal, 0.35),
        gems: [stone[0], stone[1], mix(stone[0], '#ffffff', 0.25), t.accent.b],
        wood: [t.light, mix(t.light, stone[1], 0.5), stone[1]],
        petals: [t.accent.b, t.accent.w, mix(t.accent.b, '#ffffff', 0.4)],
        stars: [metalHi, t.accent.w, t.accent.b],
      },
      t.fx || {}
    );
    palCache.set(key, p);
    return p;
  }

  // Signature move / capture / game-over effects used when an effect is set to "Match theme".
  const SIGNATURES = {
    slate: { move: 'facet', capture: 'stoneshatter', end: 'confetti' },
    onyx: { move: 'facet', capture: 'stoneshatter', end: 'petalshower' },
    jade: { move: 'facet', capture: 'gemburst', end: 'gemrain' },
    midnight: { move: 'stardust', capture: 'stoneshatter', end: 'shootingstars' },
    lagoon: { move: 'ripple', capture: 'stoneshatter', end: 'confetti' },
    sandstone: { move: 'dust', capture: 'stoneshatter', end: 'goldrain' },
    amethyst: { move: 'sparkle', capture: 'gemburst', end: 'fireworks' },
    obsidian: { move: 'comet', capture: 'explosion', end: 'fireworks' },
    ivory: { move: 'facet', capture: 'stoneshatter', end: 'champagne' },
    malachite: { move: 'facet', capture: 'gemburst', end: 'gemrain' },
    lapis: { move: 'stardust', capture: 'supernova', end: 'shootingstars' },
    lacquer: { move: 'goldleaf', capture: 'kintsugi', end: 'goldrain' },
    burl: { move: 'dust', capture: 'splinter', end: 'fireworks' },
    blush: { move: 'petal', capture: 'petals', end: 'petalshower' },
    deco: { move: 'rays', capture: 'sunburst', end: 'champagne' },
  };
  const DEFAULT_SIG = { move: 'ripple', capture: 'explosion', end: 'confetti' };

  // ---- Piece tint -------------------------------------------------------------
  // chess.com's own piece images are gradient-mapped (by brightness) onto these tones, so the
  // pieces keep their shape and shading but take on the theme's stone + metal. Each list runs
  // shadow -> highlight; `outline` is a thin rim that keeps pieces readable on either square.
  function pieceTones(id) {
    const t = theme(id);
    const metal = t.frame;
    const deep = mix(t.dark[1], '#000000', 0.55);
    const base = {
      w: [mix(t.dark[1], '#000000', 0.45), mix(t.light, t.dark[0], 0.45), mix(t.light, metal, 0.3), mix(t.light, '#ffffff', 0.55), '#ffffff'],
      b: [mix(deep, '#000000', 0.4), deep, mix(t.dark[0], '#000000', 0.3), mix(t.dark[0], metal, 0.55), mix(metal, '#ffffff', 0.35)],
      outline: { w: mix(t.dark[1], '#000000', 0.35), b: metal },
    };
    return Object.assign(base, t.pieces || {});
  }

  SC.BOARD_THEMES = THEMES;
  SC.boardTheme = theme;
  SC.boardSVG = boardSVG;
  SC.accentFor = (color, id) => theme(id).accent[color] || theme(id).accent.w;
  SC.themePalette = palette;
  SC.themeSignature = (id) => SIGNATURES[id] || DEFAULT_SIG;
  SC.mixColor = mix;
  SC.pieceTones = pieceTones;
})(typeof window !== 'undefined' ? window : globalThis);
