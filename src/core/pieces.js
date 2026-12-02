/* SkinChess — original procedurally-styled SVG piece sets.
 * One shared modern silhouette geometry (45x45 viewBox, ground line y=42) + per-set materials.
 * Rendering layers: soft contact shadow → shaded bodies → clipped top-light sheen →
 * specular highlight → engraved details. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // ---- Geometry -----------------------------------------------------------
  // Each part: [tag, attrs, role]. role: 'body' (filled + outlined), 'detail' (engraved line), 'dot' (detail fill)
  const BASE = ['path', { d: 'M8.5 40.2C8.5 38.4 10 37 12 37H33C35 37 36.5 38.4 36.5 40.2V40.6C36.5 41.4 35.9 42 35.1 42H9.9C9.1 42 8.5 41.4 8.5 40.6Z' }, 'body'];
  const RING = ['path', { d: 'M12.6 37C13.1 35.5 14.5 34.5 16.2 34.5H28.8C30.5 34.5 31.9 35.5 32.4 37Z' }, 'body'];
  const disc = (y, half, h) =>
    ['path', { d: `M${22.5 - half} ${y}C${22.5 - half} ${y - h * 0.4} ${22.5 - half * 0.6} ${y - h * 0.6} 22.5 ${y - h * 0.6}C${22.5 + half * 0.6} ${y - h * 0.6} ${22.5 + half} ${y - h * 0.4} ${22.5 + half} ${y}C${22.5 + half} ${y + h * 0.3} ${22.5 + half * 0.6} ${y + h * 0.4} 22.5 ${y + h * 0.4}C${22.5 - half * 0.6} ${y + h * 0.4} ${22.5 - half} ${y + h * 0.3} ${22.5 - half} ${y}Z` }, 'body'];
  // Waisted (concave) stem from the base ring up to a collar.
  const stem = (topY, topHalf, botHalf, botY) =>
    ['path', { d: `M${22.5 - botHalf} ${botY}C${22.5 - botHalf + 2.2} ${botY - 3.6} ${22.5 - topHalf - 0.2} ${topY + 4} ${22.5 - topHalf} ${topY}H${22.5 + topHalf}C${22.5 + topHalf + 0.2} ${topY + 4} ${22.5 + botHalf - 2.2} ${botY - 3.6} ${22.5 + botHalf} ${botY}Z` }, 'body'];

  const GEOMETRY = {
    p: [
      ['path', { d: 'M11 40.3C11 38.6 12.4 37.4 14.2 37.4H30.8C32.6 37.4 34 38.6 34 40.3V40.7C34 41.4 33.4 42 32.7 42H12.3C11.6 42 11 41.4 11 40.7Z' }, 'body'],
      stem(24.6, 2.9, 7, 37.4),
      disc(24.6, 6.4, 4.4),
      ['circle', { cx: 22.5, cy: 16.4, r: 6.1 }, 'body'],
    ],
    r: [
      BASE,
      RING,
      ['path', { d: 'M15 34.5C16 29.4 16.4 23.8 16.2 18.6H28.8C28.6 23.8 29 29.4 30 34.5Z' }, 'body'],
      ['path', { d: 'M13.4 18.6C13.4 17.4 13.7 16.5 14.3 15.9L13.1 10.4C13 9.7 13.5 9 14.2 9H16.6C17.2 9 17.6 9.4 17.6 10V12.2H20.4V10C20.4 9.4 20.8 9 21.4 9H23.6C24.2 9 24.6 9.4 24.6 10V12.2H27.4V10C27.4 9.4 27.8 9 28.4 9H30.8C31.5 9 32 9.7 31.9 10.4L30.7 15.9C31.3 16.5 31.6 17.4 31.6 18.6Z' }, 'body'],
      ['path', { d: 'M14.6 15.9H30.4M16.4 21.4H28.6' }, 'detail'],
    ],
    n: [
      BASE,
      RING,
      ['path', { d: 'M14.5 34.5C14 30.5 15.2 27.6 18.2 25.4C16 25.9 13.4 26.3 11.6 25.6C9.6 24.8 9 22.9 9.9 21.1C11.6 17.8 14.3 14.4 17.6 11.9C17.9 10.2 18.6 8.6 19.8 7.4C20.4 8.6 20.9 9.6 21.6 10.3C22.4 8.9 23.6 7.9 25.1 7.5C25.2 9 25 10.2 24.6 11.1C30.2 12.8 33.6 18.4 33.1 25.6C32.9 29 31.9 32 30.6 34.5Z' }, 'body'],
      ['path', { d: 'M25.4 11.6C29.4 14.4 31 19.4 30.4 25.8C30.1 29 29.2 31.8 28.2 34M18.2 25.4C19.6 24.4 20.6 23.2 21 21.8' }, 'detail'],
      ['ellipse', { cx: 19.7, cy: 15.6, rx: 1.45, ry: 0.85, transform: 'rotate(-28 19.7 15.6)' }, 'dot'],
      ['circle', { cx: 12.1, cy: 22.6, r: 0.75 }, 'dot'],
    ],
    b: [
      BASE,
      RING,
      stem(25.2, 2.9, 6.5, 34.5),
      disc(25.2, 7.1, 4.4),
      ['path', { d: 'M22.5 7.6C26.8 10.4 29.6 14.4 29.6 18.4C29.6 21 27.8 23 22.5 23C17.2 23 15.4 21 15.4 18.4C15.4 14.4 18.2 10.4 22.5 7.6Z' }, 'body'],
      ['circle', { cx: 22.5, cy: 5.7, r: 1.9 }, 'body'],
      ['path', { d: 'M26.4 12.4C25.4 14.4 24 16 22 17.4' }, 'detail'],
    ],
    q: [
      BASE,
      RING,
      stem(23.4, 3.3, 7, 34.5),
      disc(23.6, 7.8, 4.4),
      ['path', { d: 'M14 22C13.4 18.4 12.4 14.8 11.2 11.6C13.6 13.4 15.4 15.2 16.8 17C17.2 14.4 17.8 11.8 18.8 9.2C20.2 11.6 21.5 14 22.5 16.4C23.5 14 24.8 11.6 26.2 9.2C27.2 11.8 27.8 14.4 28.2 17C29.6 15.2 31.4 13.4 33.8 11.6C32.6 14.8 31.6 18.4 31 22C29 22.9 26.1 23.4 22.5 23.4C18.9 23.4 16 22.9 14 22Z' }, 'body'],
      ['circle', { cx: 11, cy: 10.4, r: 1.6 }, 'body'],
      ['circle', { cx: 18.8, cy: 7.9, r: 1.6 }, 'body'],
      ['circle', { cx: 26.2, cy: 7.9, r: 1.6 }, 'body'],
      ['circle', { cx: 34, cy: 10.4, r: 1.6 }, 'body'],
      ['circle', { cx: 22.5, cy: 12.6, r: 1.3 }, 'dot'],
      ['path', { d: 'M14.6 19.8C19.6 21 25.4 21 30.4 19.8' }, 'detail'],
    ],
    k: [
      BASE,
      RING,
      stem(23.4, 3.3, 7, 34.5),
      disc(23.6, 7.8, 4.4),
      ['path', { d: 'M14 22C13 18.6 13.2 15.6 15.4 14.2C17.6 12.8 20.4 13.6 22.5 15.8C24.6 13.6 27.4 12.8 29.6 14.2C31.8 15.6 32 18.6 31 22C29 22.9 26.1 23.4 22.5 23.4C18.9 23.4 16 22.9 14 22Z' }, 'body'],
      ['path', { d: 'M21.3 4.2C21.3 3.7 21.7 3.4 22.2 3.4H22.8C23.3 3.4 23.7 3.7 23.7 4.2V6.6H26C26.5 6.6 26.8 7 26.8 7.4V8.2C26.8 8.7 26.5 9 26 9H23.7V14.2H21.3V9H19C18.5 9 18.2 8.7 18.2 8.2V7.4C18.2 7 18.5 6.6 19 6.6H21.3Z' }, 'body'],
      ['path', { d: 'M14.6 19.8C19.6 21 25.4 21 30.4 19.8' }, 'detail'],
    ],
  };

  // Specular highlight placement per piece: [cx, cy, rx, ry, rotation]
  const SHINE = {
    p: [20.3, 14.2, 1.5, 2.6, -35],
    r: [18.6, 24, 1.1, 5.2, 4],
    n: [27.4, 17.6, 1.1, 4.4, -22],
    b: [19.6, 14.4, 1.3, 3.6, 22],
    q: [17.6, 17.6, 1, 2.6, -14],
    k: [17.4, 17.6, 1.1, 2.4, -24],
  };

  // ---- Materials ----------------------------------------------------------
  // fill: gradient stops (left→right cylindrical shading) or a single colour.
  // sheen: strength of the top-down light overlay. shine: specular highlight strength.
  // glow: neon blur radius. flat: skip lighting entirely.
  const SETS = {
    studio: {
      name: 'Studio Matte',
      w: { fill: ['#dcdde3', '#ffffff', '#f3f3f6', '#c9cbd3'], stroke: '#6b6e7a', detail: '#9a9daa', sw: 0.9, sheen: 0.35, shine: 0.55 },
      b: { fill: ['#1c1e24', '#4a4e5a', '#2b2e36', '#141519'], stroke: '#0b0c0f', detail: '#5d6270', sw: 0.9, sheen: 0.22, shine: 0.35 },
      accent: { w: '#ffffff', b: '#9aa6ff' },
    },
    aurora: {
      name: 'Aurora Pastel',
      w: { fill: ['#a8e6ff', '#fdfcff', '#f5d9ff', '#ffc4dc'], stroke: '#9b8ec4', detail: '#b9a8e0', sw: 0.9, sheen: 0.45, shine: 0.7 },
      b: { fill: ['#2b1b5c', '#7b5cff', '#4a2c9a', '#1b0f3d'], stroke: '#150a30', detail: '#a993ff', sw: 0.9, sheen: 0.3, shine: 0.5 },
      accent: { w: '#ffc4f0', b: '#8f7bff' },
    },
    ivory: {
      name: 'Ivory & Ebony',
      w: { fill: ['#d9cdb3', '#fffdf6', '#f1e8d4', '#c9bb9c'], stroke: '#5a4a36', detail: '#8a785e', sw: 1, sheen: 0.3, shine: 0.5 },
      b: { fill: ['#1a1714', '#5a524a', '#2c2824', '#0d0b0a'], stroke: '#050403', detail: '#8a7f6c', sw: 1, sheen: 0.2, shine: 0.35 },
      accent: { w: '#fff4d6', b: '#ffb347' },
    },
    neon: {
      name: 'Neon Arcade',
      w: { fill: 'rgba(20,255,240,0.14)', stroke: '#3ff8ff', detail: '#b8fdff', sw: 1.3, glow: 1.2, flat: true },
      b: { fill: 'rgba(255,40,200,0.14)', stroke: '#ff4fd8', detail: '#ffc2f2', sw: 1.3, glow: 1.2, flat: true },
      accent: { w: '#3ff8ff', b: '#ff4fd8' },
    },
    royal: {
      name: 'Royal Gold',
      w: { fill: ['#a5790a', '#fff3b0', '#e2b52a', '#7a5a00'], stroke: '#5a4100', detail: '#8a6a10', sw: 0.9, sheen: 0.3, shine: 0.8 },
      b: { fill: ['#120c22', '#4b3a78', '#24193f', '#0a0614'], stroke: '#d8b440', detail: '#d8b440', sw: 0.9, sheen: 0.2, shine: 0.45 },
      accent: { w: '#ffd24a', b: '#b48cff' },
    },
    glass: {
      name: 'Crystal Glass',
      w: { fill: ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.85)', 'rgba(230,240,255,0.55)', 'rgba(200,215,240,0.4)'], stroke: 'rgba(255,255,255,0.98)', detail: 'rgba(120,150,200,0.9)', sw: 1, sheen: 0.4, shine: 0.9 },
      b: { fill: ['rgba(10,20,50,0.75)', 'rgba(80,110,180,0.7)', 'rgba(20,35,80,0.75)', 'rgba(5,10,30,0.8)'], stroke: 'rgba(150,190,255,0.95)', detail: 'rgba(170,200,255,0.9)', sw: 1, sheen: 0.3, shine: 0.8 },
      accent: { w: '#e6f2ff', b: '#7fb0ff' },
    },
    elemental: {
      name: 'Frost & Magma',
      w: { fill: ['#6fb8e3', '#f2fdff', '#bfe9fb', '#4d97c8'], stroke: '#1d5f8a', detail: '#3a87b8', sw: 0.9, sheen: 0.35, shine: 0.8 },
      b: { fill: ['#8a1500', '#ffcf4a', '#ff6a1f', '#6a0e00'], stroke: '#3a0800', detail: '#ffd27a', sw: 0.9, sheen: 0.25, shine: 0.5 },
      accent: { w: '#9ee8ff', b: '#ff7b25' },
    },
    gems: {
      name: 'Emerald & Ruby',
      w: { fill: ['#0b7a45', '#b6ffd8', '#20c070', '#075a32'], stroke: '#04401f', detail: '#c8ffe0', sw: 0.9, sheen: 0.3, shine: 0.85 },
      b: { fill: ['#6e001c', '#ff9fb2', '#d0103a', '#4a0012'], stroke: '#3a000e', detail: '#ffd0da', sw: 0.9, sheen: 0.3, shine: 0.85 },
      accent: { w: '#3dffa0', b: '#ff3d6a' },
    },
    pixel: {
      name: 'Pixel Classic',
      pixel: true,
      w: { ramp: ['#ffffff', '#e4eaf2', '#bcc7d8', '#8c9ab4', '#5f6b88'], outline: '#1c1a2c', sticker: '#ffffff', shadow: 'rgba(28,26,60,0.35)' },
      b: { ramp: ['#8e9cc0', '#5d6888', '#414a66', '#2d3249', '#1d1f31'], outline: '#121120', sticker: '#ffffff', shadow: 'rgba(28,26,60,0.35)' },
      accent: { w: '#e4eaf2', b: '#8e9cc0' },
    },
    pixelRoyal: {
      name: 'Pixel Gold & Indigo',
      pixel: true,
      w: { ramp: ['#fff7d1', '#ffd45e', '#f6a535', '#c8652c', '#7d2f27'], outline: '#2a1418', sticker: '#ffffff', shadow: 'rgba(28,26,60,0.35)' },
      b: { ramp: ['#94aef0', '#5c74d0', '#3c4ca4', '#283276', '#191c4c'], outline: '#100f2a', sticker: '#ffffff', shadow: 'rgba(28,26,60,0.35)' },
      accent: { w: '#ffd45e', b: '#7f97ff' },
    },
    flat: {
      name: 'Flat Minimal',
      w: { fill: '#fafafa', stroke: '#3a3a3a', detail: '#9a9a9a', sw: 1, flat: true },
      b: { fill: '#2f3136', stroke: '#141518', detail: '#8a8f99', sw: 1, flat: true },
      accent: { w: '#ffffff', b: '#8ab4ff' },
    },
  };

  function attrs(obj) {
    return Object.keys(obj).map((k) => `${k}="${obj[k]}"`).join(' ');
  }

  function pieceSVG(setId, color, type) {
    const set = SETS[setId] || SETS.studio;
    const m = set[color];
    if (set.pixel) return SC.pixelPieceSVG(setId, m, type);
    const parts = GEOMETRY[type] || GEOMETRY.p;
    const bodies = parts.filter((p) => p[2] === 'body');
    const defs = [];
    let fill = m.fill;
    if (Array.isArray(m.fill)) {
      const stops = m.fill
        .map((c, i) => `<stop offset="${(i / (m.fill.length - 1)) * 100}%" stop-color="${c}"/>`)
        .join('');
      defs.push(`<linearGradient id="f" x1="0.15" y1="0" x2="0.85" y2="0.12" gradientUnits="objectBoundingBox">${stops}</linearGradient>`);
      fill = 'url(#f)';
    }
    let out = '';

    // Soft contact shadow under the base.
    if (!m.flat) {
      defs.push('<radialGradient id="cs"><stop offset="0" stop-color="#000" stop-opacity="0.32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>');
      out += '<ellipse cx="22.5" cy="42" rx="15.5" ry="2.2" fill="url(#cs)"/>';
    }

    let groupFilter = '';
    if (m.glow) {
      defs.push(
        `<filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${m.glow}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
      );
      groupFilter = ' filter="url(#g)"';
    }

    const bodyMarkup = bodies
      .map(([tag, a]) => `<${tag} ${attrs(a)} fill="${fill}" stroke="${m.stroke}" stroke-width="${m.sw}" stroke-linejoin="round"/>`)
      .join('');

    // Top-down studio light + bottom occlusion, clipped to the silhouette so overlaps don't stack.
    let lighting = '';
    if (!m.flat) {
      const sheen = m.sheen == null ? 0.3 : m.sheen;
      defs.push(`<clipPath id="c">${bodies.map(([tag, a]) => `<${tag} ${attrs(a)}/>`).join('')}</clipPath>`);
      defs.push(
        '<linearGradient id="v" x1="0" y1="0" x2="0" y2="1">' +
          `<stop offset="0" stop-color="#fff" stop-opacity="${sheen}"/>` +
          '<stop offset="0.45" stop-color="#fff" stop-opacity="0"/>' +
          '<stop offset="0.8" stop-color="#000" stop-opacity="0"/>' +
          `<stop offset="1" stop-color="#000" stop-opacity="${(sheen * 0.6).toFixed(2)}"/></linearGradient>`
      );
      lighting += '<rect x="0" y="0" width="45" height="45" fill="url(#v)" clip-path="url(#c)"/>';
      if (m.shine) {
        defs.push('<radialGradient id="s"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>');
        const [cx, cy, rx, ry, rot] = SHINE[type];
        lighting += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="url(#s)" opacity="${m.shine}" clip-path="url(#c)"/>`;
      }
    }

    const details = parts
      .map(([tag, a, role]) => {
        if (role === 'detail')
          return `<${tag} ${attrs(a)} fill="none" stroke="${m.detail}" stroke-width="${(m.sw * 0.8).toFixed(2)}" stroke-linecap="round"/>`;
        if (role === 'dot') return `<${tag} ${attrs(a)} fill="${m.detail}"/>`;
        return '';
      })
      .join('');

    out += `<g${groupFilter}>${bodyMarkup}</g>${lighting}<g${groupFilter}>${details}</g>`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45">` +
      (defs.length ? `<defs>${defs.join('')}</defs>` : '') +
      out +
      `</svg>`
    );
  }

  SC.PIECE_SETS = SETS;
  SC.PIECE_TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
  SC.pieceSVG = pieceSVG;
  SC.pieceAccent = function (setId, color) {
    const set = SETS[setId] || SETS.studio;
    return set.accent[color];
  };
})(typeof window !== 'undefined' ? window : globalThis);
