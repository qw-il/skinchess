/* SkinChess — original procedurally-styled SVG piece sets.
 * One shared silhouette geometry (45x45 viewBox) + per-set material styles. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // ---- Geometry -----------------------------------------------------------
  // Each part: [tag, attrs, role]. role: 'body' (filled + outlined), 'detail' (line), 'dot' (detail fill)
  const BASE = ['rect', { x: 9.5, y: 36, width: 26, height: 5, rx: 2 }, 'body'];
  const GEOMETRY = {
    p: [
      ['path', { d: 'M16 36 L18.5 25 H26.5 L29 36 Z' }, 'body'],
      ['rect', { x: 14.5, y: 22.5, width: 16, height: 3, rx: 1.5 }, 'body'],
      ['circle', { cx: 22.5, cy: 16.5, r: 6 }, 'body'],
      ['rect', { x: 12, y: 36, width: 21, height: 5, rx: 2 }, 'body'],
    ],
    r: [
      ['path', { d: 'M13.5 36 L15 18 H30 L31.5 36 Z' }, 'body'],
      ['path', { d: 'M11.5 18 V9 H16.5 V12.5 H20 V9 H25 V12.5 H28.5 V9 H33.5 V18 Z' }, 'body'],
      ['path', { d: 'M15.2 21 H29.8 M14.4 32.5 H30.6' }, 'detail'],
      BASE,
    ],
    n: [
      ['path', { d: 'M14 36 C14 30 16 27 19.5 24.5 C17 24.8 13.5 25.6 11.3 24.6 C9.2 23.6 9 21.6 10.2 19.6 L18.5 11 L19.5 6.5 L23 9.8 C29.5 10.5 33.5 17 32.6 25 L31.5 36 Z' }, 'body'],
      ['path', { d: 'M24 11 C28.5 13.5 30.3 18.5 29.6 25.5' }, 'detail'],
      ['circle', { cx: 19.3, cy: 14.6, r: 1.3 }, 'dot'],
      ['circle', { cx: 12.4, cy: 21.6, r: 0.8 }, 'dot'],
      BASE,
    ],
    b: [
      ['path', { d: 'M15.5 36 L19 26 H26 L29.5 36 Z' }, 'body'],
      ['rect', { x: 14.5, y: 23, width: 16, height: 3, rx: 1.5 }, 'body'],
      ['path', { d: 'M22.5 7.5 C29 12 30.5 19 27.5 23 H17.5 C14.5 19 16 12 22.5 7.5 Z' }, 'body'],
      ['circle', { cx: 22.5, cy: 5.8, r: 2 }, 'body'],
      ['path', { d: 'M25.6 12.2 L21.4 18.2' }, 'detail'],
      BASE,
    ],
    q: [
      ['path', { d: 'M13.5 36 L16.5 24 H28.5 L31.5 36 Z' }, 'body'],
      ['path', { d: 'M12.5 25 L9.5 13 L14.5 18.5 L16.5 10 L20 18 L22.5 8.5 L25 18 L28.5 10 L30.5 18.5 L35.5 13 L32.5 25 Z' }, 'body'],
      ['circle', { cx: 9.5, cy: 12, r: 1.9 }, 'body'],
      ['circle', { cx: 16.5, cy: 9, r: 1.9 }, 'body'],
      ['circle', { cx: 22.5, cy: 7.3, r: 1.9 }, 'body'],
      ['circle', { cx: 28.5, cy: 9, r: 1.9 }, 'body'],
      ['circle', { cx: 35.5, cy: 12, r: 1.9 }, 'body'],
      ['path', { d: 'M13.6 22.2 Q22.5 19.8 31.4 22.2 M15 32.5 H30' }, 'detail'],
      BASE,
    ],
    k: [
      ['path', { d: 'M13.5 36 L16.5 25 H28.5 L31.5 36 Z' }, 'body'],
      ['path', { d: 'M12 25.5 C11 19 15 15.5 22.5 15.5 C30 15.5 34 19 33 25.5 Z' }, 'body'],
      ['path', { d: 'M21 3.5 H24 V6.8 H27.2 V9.8 H24 V15.5 H21 V9.8 H17.8 V6.8 H21 Z' }, 'body'],
      ['path', { d: 'M14.6 21.5 Q22.5 18.6 30.4 21.5 M15 32.5 H30' }, 'detail'],
      BASE,
    ],
  };

  // ---- Materials ----------------------------------------------------------
  // fill: array of gradient stops (left→right, cylindrical shading) or a single colour.
  // glow: neon blur radius. shine: adds a soft specular highlight.
  const SETS = {
    ivory: {
      name: 'Ivory & Ebony',
      w: { fill: ['#d9cdb3', '#fffdf6', '#f1e8d4', '#c9bb9c'], stroke: '#2b2118', detail: '#6b5a44', sw: 1.4 },
      b: { fill: ['#1a1714', '#5a524a', '#2c2824', '#0d0b0a'], stroke: '#050403', detail: '#bfb39a', sw: 1.4 },
      accent: { w: '#fff4d6', b: '#ffb347' },
    },
    neon: {
      name: 'Neon Arcade',
      w: { fill: 'rgba(20,255,240,0.16)', stroke: '#3ff8ff', detail: '#b8fdff', sw: 1.6, glow: 1.3 },
      b: { fill: 'rgba(255,40,200,0.16)', stroke: '#ff4fd8', detail: '#ffc2f2', sw: 1.6, glow: 1.3 },
      accent: { w: '#3ff8ff', b: '#ff4fd8' },
    },
    royal: {
      name: 'Royal Gold',
      w: { fill: ['#a5790a', '#fff3b0', '#e2b52a', '#7a5a00'], stroke: '#4a3500', detail: '#7a5a00', sw: 1.3, shine: true },
      b: { fill: ['#120c22', '#4b3a78', '#24193f', '#0a0614'], stroke: '#e8c44a', detail: '#e8c44a', sw: 1.3 },
      accent: { w: '#ffd24a', b: '#b48cff' },
    },
    glass: {
      name: 'Crystal Glass',
      w: { fill: ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.85)', 'rgba(230,240,255,0.55)', 'rgba(200,215,240,0.4)'], stroke: 'rgba(255,255,255,0.98)', detail: 'rgba(120,150,200,0.9)', sw: 1.3, shine: true, shadow: true },
      b: { fill: ['rgba(10,20,50,0.75)', 'rgba(80,110,180,0.7)', 'rgba(20,35,80,0.75)', 'rgba(5,10,30,0.8)'], stroke: 'rgba(150,190,255,0.95)', detail: 'rgba(170,200,255,0.9)', sw: 1.3, shine: true },
      accent: { w: '#e6f2ff', b: '#7fb0ff' },
    },
    elemental: {
      name: 'Frost & Magma',
      w: { fill: ['#6fb8e3', '#f2fdff', '#bfe9fb', '#4d97c8'], stroke: '#164e73', detail: '#2a77a8', sw: 1.3, shine: true },
      b: { fill: ['#8a1500', '#ffcf4a', '#ff6a1f', '#6a0e00'], stroke: '#2a0600', detail: '#ffe08a', sw: 1.3 },
      accent: { w: '#9ee8ff', b: '#ff7b25' },
    },
    gems: {
      name: 'Emerald & Ruby',
      w: { fill: ['#0b7a45', '#b6ffd8', '#20c070', '#075a32'], stroke: '#03301a', detail: '#e8fff2', sw: 1.3, shine: true },
      b: { fill: ['#6e001c', '#ff9fb2', '#d0103a', '#4a0012'], stroke: '#2a000a', detail: '#ffe0e6', sw: 1.3, shine: true },
      accent: { w: '#3dffa0', b: '#ff3d6a' },
    },
    flat: {
      name: 'Flat Minimal',
      w: { fill: '#fafafa', stroke: '#2d2d2d', detail: '#9a9a9a', sw: 1.2 },
      b: { fill: '#2f3136', stroke: '#111214', detail: '#8a8f99', sw: 1.2 },
      accent: { w: '#ffffff', b: '#8ab4ff' },
    },
  };

  function attrs(obj) {
    return Object.keys(obj).map((k) => `${k}="${obj[k]}"`).join(' ');
  }

  function pieceSVG(setId, color, type) {
    const set = SETS[setId] || SETS.ivory;
    const m = set[color];
    const defs = [];
    let fill = m.fill;
    if (Array.isArray(m.fill)) {
      const stops = m.fill
        .map((c, i) => `<stop offset="${(i / (m.fill.length - 1)) * 100}%" stop-color="${c}"/>`)
        .join('');
      defs.push(`<linearGradient id="f" x1="0" y1="0" x2="1" y2="0.25">${stops}</linearGradient>`);
      fill = 'url(#f)';
    }
    let groupFilter = '';
    if (m.glow) {
      defs.push(
        `<filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${m.glow}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
      );
      groupFilter = ' filter="url(#g)"';
    }
    const parts = GEOMETRY[type] || GEOMETRY.p;
    const body = parts
      .map(([tag, a, role]) => {
        if (role === 'detail')
          return `<${tag} ${attrs(a)} fill="none" stroke="${m.detail}" stroke-width="${m.sw * 0.85}" stroke-linecap="round"/>`;
        if (role === 'dot') return `<${tag} ${attrs(a)} fill="${m.detail}"/>`;
        return `<${tag} ${attrs(a)} fill="${fill}" stroke="${m.stroke}" stroke-width="${m.sw}" stroke-linejoin="round"/>`;
      })
      .join('');
    let shine = '';
    if (m.shine) {
      defs.push(
        '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
      );
      shine = '<ellipse cx="18" cy="20" rx="2.2" ry="9" fill="url(#s)" transform="rotate(12 18 20)" opacity="0.8"/>';
      if (type === 'p') shine = '<ellipse cx="20.3" cy="14.5" rx="1.8" ry="3" fill="url(#s)"/>';
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45">` +
      (defs.length ? `<defs>${defs.join('')}</defs>` : '') +
      `<g${groupFilter}>${body}</g>${shine}</svg>`
    );
  }

  SC.PIECE_SETS = SETS;
  SC.PIECE_TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
  SC.pieceSVG = pieceSVG;
  SC.pieceAccent = function (setId, color) {
    const set = SETS[setId] || SETS.ivory;
    return set.accent[color];
  };
})(typeof window !== 'undefined' ? window : globalThis);
