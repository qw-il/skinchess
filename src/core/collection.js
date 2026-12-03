/* SkinChess — "Grandmaster Collection": luxury material boards with ornamental frames.
 *
 * Boards are 800x800 SVGs (100 units per square; a8 = top-left, light). Textures (marble
 * veins, malachite bands, lapis flecks, pearl shimmer, burl and rosewood grain) are built from
 * feTurbulence filters; inlays (engraving, constellations, kintsugi, seigaiha, deco fans) are
 * drawn as gold vector lines. Frames are separate SVGs in a -32..1032 viewBox around a
 * 0..1000 board, shown in a ::after layer that sits just outside the board edge. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // ---- helpers -------------------------------------------------------------------
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  const SQ = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) SQ.push({ x: c * 100, y: r * 100, dark: (r + c) % 2 === 1, i: r * 8 + c });
  const DARK = SQ.filter((s) => s.dark);
  const LIGHT = SQ.filter((s) => !s.dark);
  const sqPath = (list, inset) => list.map(({ x, y }) => `M${x + (inset || 0)} ${y + (inset || 0)}h${100 - 2 * (inset || 0)}v${100 - 2 * (inset || 0)}h${-100 + 2 * (inset || 0)}z`).join('');
  const GRID = (() => {
    let d = '';
    for (let i = 0; i <= 8; i++) d += `M${i * 100} 0V800M0 ${i * 100}H800`;
    return d;
  })();

  // Turbulence → colour layer. alpha = aR * noiseR + a0. Optional banding table on the noise.
  function noiseFilter(id, { type = 'fractalNoise', freq, oct = 3, seed = 1, color, aR, a0, bands }) {
    const [r, g, b] = color.match(/\w\w/g).map((h) => (parseInt(h, 16) / 255).toFixed(3));
    const banding = bands ? `<feComponentTransfer><feFuncR type="table" tableValues="${bands}"/></feComponentTransfer>` : '';
    return (
      `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="${type}" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}"/>${banding}` +
      `<feColorMatrix values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${aR} 0 0 0 ${a0}"/></filter>`
    );
  }
  const layer = (filter, clip, opacity) =>
    `<rect width="800" height="800" filter="url(#${filter})"${clip ? ` clip-path="url(#${clip})"` : ''}${opacity != null ? ` opacity="${opacity}"` : ''}/>`;
  const clips = () =>
    `<clipPath id="b-dk"><path d="${sqPath(DARK)}"/></clipPath><clipPath id="b-lt"><path d="${sqPath(LIGHT)}"/></clipPath>`;
  const sheen = (a) =>
    `<linearGradient id="b-sh" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${a}"/><stop offset="0.55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.1"/></linearGradient>`;
  const svg = (defs, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="none"><defs>${defs}</defs>${body}<rect width="800" height="800" fill="url(#b-sh)"/></svg>`;

  // Marble veins: seeded wandering curves (mostly diagonal) with occasional branches.
  function veins(seed, count, color, clip) {
    const rand = rng(seed);
    let sharp = '';
    for (let v = 0; v < count; v++) {
      let x = rand() * 900 - 50;
      let y = rand() * 900 - 50;
      let ang = Math.PI * (0.15 + rand() * 0.35) * (rand() < 0.5 ? 1 : -1) + (rand() < 0.5 ? 0 : Math.PI);
      const steps = 6 + Math.floor(rand() * 8);
      let d = `M${r1(x)} ${r1(y)}`;
      for (let i = 0; i < steps; i++) {
        ang += (rand() - 0.5) * 0.45;
        const len = 25 + rand() * 45;
        const cx = x + Math.cos(ang) * len * 0.5 + (rand() - 0.5) * 20;
        const cy = y + Math.sin(ang) * len * 0.5 + (rand() - 0.5) * 20;
        x += Math.cos(ang) * len;
        y += Math.sin(ang) * len;
        d += `Q${r1(cx)} ${r1(cy)} ${r1(x)} ${r1(y)}`;
        if (rand() < 0.18) d += `M${r1(x)} ${r1(y)}q${r1((rand() - 0.5) * 60)} ${r1((rand() - 0.5) * 60)} ${r1((rand() - 0.5) * 90)} ${r1((rand() - 0.5) * 90)}M${r1(x)} ${r1(y)}`;
      }
      const w = r1(0.6 + rand() * 1.8);
      const op = r1(0.35 + rand() * 0.45);
      sharp += `<path d="${d}" stroke-width="${w}" opacity="${op}"/>`;
    }
    return (
      `<g clip-path="url(#${clip})" fill="none" stroke="${color}" stroke-linecap="round">` +
      `<g filter="url(#b-vb)" stroke-width="4" opacity="0.35">${sharp.replace(/stroke-width="[\d.]+"/g, 'stroke-width="4"')}</g>${sharp}</g>`
    );
  }
  const VEIN_BLUR = '<filter id="b-vb" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3"/></filter>';

  // Four-point star centred at (x, y).
  const star4 = (x, y, r, w) => {
    const s = r * (w || 0.22);
    return `M${x} ${y - r}L${x + s} ${y - s}L${x + r} ${y}L${x + s} ${y + s}L${x} ${y + r}L${x - s} ${y + s}L${x - r} ${y}L${x - s} ${y - s}Z`;
  };

  // ---- boards ----------------------------------------------------------------------
  function malachite() {
    const GOLD = '#c9a45c';
    let eng = '';
    for (const { x, y } of DARK) {
      eng += `M${x + 7} ${y + 7}h86v86h-86z`;
      eng += `M${x + 7} ${y + 7}L${x + 93} ${y + 93}M${x + 93} ${y + 7}L${x + 7} ${y + 93}`;
      eng += `M${x + 50} ${y + 7}L${x + 93} ${y + 50}L${x + 50} ${y + 93}L${x + 7} ${y + 50}Z`;
    }
    let stars = '';
    for (const { x, y } of DARK) stars += star4(x + 50, y + 50, 13, 0.25);
    const defs =
      clips() + sheen(0.14) + VEIN_BLUR +
      noiseFilter('b-ml', { freq: '0.012 0.02', oct: 3, seed: 3, color: '#0a2e20', aR: 0.75, a0: 0, bands: '0 1 0 1 0 1 0 1 0 1 0 1 0 1 0 1 0' }) +
      noiseFilter('b-mh', { freq: '0.012 0.02', oct: 3, seed: 3, color: '#4fae84', aR: 0.4, a0: 0, bands: '1 0 0 1 0 0 1 0 0 1 0 0 1 0 0 1' }) +
      '<linearGradient id="b-gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a7556"/><stop offset="1" stop-color="#174a37"/></linearGradient>';
    return svg(
      defs,
      '<rect width="800" height="800" fill="#f5f0e6"/>' + veins(77, 16, '#cbc5ba', 'b-lt') + veins(7, 14, '#c49c4c', 'b-lt') +
        `<path d="${sqPath(LIGHT, 6)}" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity="0.55"/>` +
        '<rect width="800" height="800" fill="url(#b-gd)" clip-path="url(#b-dk)"/>' + layer('b-ml', 'b-dk') + layer('b-mh', 'b-dk') +
        `<path d="${eng}" fill="none" stroke="${GOLD}" stroke-width="1.6" opacity="0.85"/>` +
        `<path d="${stars}" fill="${GOLD}" opacity="0.9"/>` +
        `<path d="${GRID}" stroke="${GOLD}" stroke-width="2" opacity="0.8"/>`
    );
  }

  function lapis() {
    const GOLD = '#d9b968';
    const rand = rng(42);
    let lines = '';
    let dots = '';
    let stars = '';
    DARK.forEach(({ x, y }, k) => {
      if (k % 3 === 1) {
        stars += star4(x + 50, y + 50, 16, 0.16) + star4(x + 50, y + 50, 7, 0.5);
      } else {
        const n = 3 + Math.floor(rand() * 3);
        const p = [];
        for (let i = 0; i < n; i++) p.push([x + 15 + rand() * 70, y + 15 + rand() * 70]);
        p.sort((a, b) => a[0] - b[0]);
        lines += 'M' + p.map(([a, b]) => `${r1(a)} ${r1(b)}`).join('L');
        for (const [a, b] of p) dots += `<circle cx="${r1(a)}" cy="${r1(b)}" r="${r1(2 + rand() * 1.8)}"/>`;
      }
    });
    const defs =
      clips() + sheen(0.12) +
      noiseFilter('b-pl', { freq: '0.011', oct: 3, seed: 5, color: '#ffffff', aR: 0, a0: 0 }).replace(
        /<feColorMatrix[^>]*\/>/,
        '<feColorMatrix values="0.6 0 0 0 0.4  0 0.6 0 0 0.42  0 0 0.6 0 0.45  0 0 0 0 0.3"/>'
      ) +
      noiseFilter('b-pw', { type: 'turbulence', freq: '0.03 0.008', oct: 3, seed: 8, color: '#ffffff', aR: 2.6, a0: -0.15 }) +
      noiseFilter('b-lm', { freq: '0.02', oct: 4, seed: 2, color: '#0c1640', aR: 1.4, a0: -0.45 }) +
      noiseFilter('b-lf', { freq: '0.85', oct: 1, seed: 9, color: '#e8c873', aR: 9, a0: -6.9 });
    let rings = '';
    for (const rr of [130, 230, 330]) rings += `<circle cx="400" cy="400" r="${rr}"/>`;
    return svg(
      defs,
      '<rect width="800" height="800" fill="#eceef3"/>' + layer('b-pl', 'b-lt') + layer('b-pw', 'b-lt', 0.55) +
        '<rect width="800" height="800" fill="#223577" clip-path="url(#b-dk)"/>' + layer('b-lm', 'b-dk') + layer('b-lf', 'b-dk') +
        `<g fill="none" stroke="${GOLD}" stroke-width="1.3" opacity="0.4">${rings}<path d="M70 400H730M400 70V730M166 166L634 634M634 166L166 634"/></g>` +
        `<path d="${lines}" fill="none" stroke="${GOLD}" stroke-width="1.2" opacity="0.85" clip-path="url(#b-dk)"/>` +
        `<g fill="${GOLD}" clip-path="url(#b-dk)">${dots}</g>` +
        `<path d="${stars}" fill="${GOLD}"/>` +
        `<path d="${GRID}" stroke="${GOLD}" stroke-width="1.4" opacity="0.55"/>`
    );
  }

  function lacquer() {
    const GOLD = '#d6b25e';
    const rand = rng(1234);
    // Kintsugi: jagged gold seams running edge-to-edge across selected black squares.
    let cracks = '';
    DARK.forEach(({ x, y }, k) => {
      if (k % 5 === 2 || k % 7 === 0) {
        const vertical = rand() < 0.5;
        let px = vertical ? x + 20 + rand() * 60 : x;
        let py = vertical ? y : y + 20 + rand() * 60;
        let d = `M${r1(px)} ${r1(py)}`;
        for (let s = 1; s <= 6; s++) {
          if (vertical) {
            py = y + (s * 100) / 6;
            px = Math.min(x + 95, Math.max(x + 5, px + (rand() - 0.5) * 26));
          } else {
            px = x + (s * 100) / 6;
            py = Math.min(y + 95, Math.max(y + 5, py + (rand() - 0.5) * 26));
          }
          d += `L${r1(px)} ${r1(py)}`;
          if (s === 3 && rand() < 0.7) d += `M${r1(px)} ${r1(py)}l${r1((rand() - 0.5) * 40)} ${r1(15 + rand() * 18)}M${r1(px)} ${r1(py)}`;
        }
        cracks += d;
      }
    });
    // Seigaiha (overlapping wave scales) on some cream squares.
    const waves = LIGHT.filter((s, k) => k % 3 === 0 || k % 7 === 3);
    const scale = (cx, cy) => [12, 8.5, 5, 1.8].map((rr) => `<circle cx="${cx}" cy="${cy}" r="${rr}"/>`).join('');
    const pattern =
      '<pattern id="b-sg" width="24" height="12" patternUnits="userSpaceOnUse">' +
      `<g fill="#efe2c2" stroke="${GOLD}" stroke-width="1.2">${scale(0, 0)}${scale(24, 0)}${scale(12, 6)}${scale(0, 12)}${scale(24, 12)}</g></pattern>`;
    const defs =
      clips() + sheen(0.1) + pattern +
      noiseFilter('b-cr', { freq: '0.6', oct: 2, seed: 4, color: '#8c7a50', aR: 0.7, a0: -0.3 }) +
      '<linearGradient id="b-lq" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#232325"/><stop offset="0.45" stop-color="#0b0b0c"/><stop offset="1" stop-color="#151516"/></linearGradient>';
    return svg(
      defs,
      '<rect width="800" height="800" fill="#efe2c2"/>' + layer('b-cr', 'b-lt', 0.35) +
        `<path d="${sqPath(waves)}" fill="url(#b-sg)"/>` +
        '<rect width="800" height="800" fill="url(#b-lq)" clip-path="url(#b-dk)"/>' +
        `<path d="${cracks}" fill="none" stroke="${GOLD}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" clip-path="url(#b-dk)"/>` +
        `<path d="${cracks}" fill="none" stroke="#fff3c4" stroke-width="0.8" opacity="0.6" clip-path="url(#b-dk)"/>` +
        `<path d="${GRID}" stroke="${GOLD}" stroke-width="1.2" opacity="0.5"/>`
    );
  }

  function burl() {
    const BRASS = '#c9a14f';
    let tri = '';
    let inlay = '';
    for (const { x, y } of DARK) {
      tri += `M${x} ${y}L${x + 100} ${y}L${x + 50} ${y + 50}ZM${x} ${y + 100}L${x + 100} ${y + 100}L${x + 50} ${y + 50}Z`;
      inlay += `M${x + 5} ${y + 5}h90v90h-90z M${x} ${y}L${x + 100} ${y + 100}M${x + 100} ${y}L${x} ${y + 100}`;
      inlay += `M${x + 50} ${y + 40}L${x + 60} ${y + 50}L${x + 50} ${y + 60}L${x + 40} ${y + 50}Z`;
    }
    const defs =
      clips() + sheen(0.12) +
      noiseFilter('b-bu', { freq: '0.018', oct: 4, seed: 6, color: '#6b3510', aR: 0.8, a0: 0, bands: '0 1 0 0.7 0 1 0 0.6 0 1 0 0.7 0 1 0' }) +
      noiseFilter('b-bk', { type: 'turbulence', freq: '0.05', oct: 3, seed: 13, color: '#3e1c06', aR: -9, a0: 0.6 }) +
      noiseFilter('b-rw', { freq: '0.003 0.07', oct: 3, seed: 21, color: '#1c0b05', aR: 0.6, a0: 0, bands: '0 1 0 1 0 1 0 1 0' }) +
      '<radialGradient id="b-am" cx="0.4" cy="0.35" r="0.9"><stop offset="0" stop-color="#e3a65a"/><stop offset="1" stop-color="#b9742e"/></radialGradient>';
    return svg(
      defs,
      '<rect width="800" height="800" fill="url(#b-am)"/>' + layer('b-bu', 'b-lt', 0.55) + layer('b-bk', 'b-lt', 0.6) +
        '<rect width="800" height="800" fill="#5a2a17" clip-path="url(#b-dk)"/>' +
        `<path d="${tri}" fill="#7a3d22" opacity="0.65"/>` + layer('b-rw', 'b-dk') +
        `<path d="${inlay}" fill="none" stroke="${BRASS}" stroke-width="1.6" opacity="0.85"/>` +
        `<path d="${GRID}" stroke="#2a1208" stroke-width="2.5" opacity="0.6"/>`
    );
  }

  function blush() {
    const ROSE = '#c99383';
    let eng = '';
    for (const { x, y } of DARK) {
      eng += `M${x + 6} ${y + 6}h88v88h-88z M${x + 6} ${y + 6}L${x + 94} ${y + 94}M${x + 94} ${y + 6}L${x + 6} ${y + 94}`;
      eng += `M${x + 50} ${y + 26}L${x + 74} ${y + 50}L${x + 50} ${y + 74}L${x + 26} ${y + 50}Z`;
    }
    const defs =
      clips() + sheen(0.16) + VEIN_BLUR +
      noiseFilter('b-cm', { freq: '0.03', oct: 3, seed: 12, color: '#2a2a2e', aR: 0.6, a0: -0.15 });
    return svg(
      defs,
      '<rect width="800" height="800" fill="#f4e0da"/>' + veins(91, 14, '#c3b8ba', 'b-lt') + veins(31, 14, '#bd8a7e', 'b-lt') +
        '<rect width="800" height="800" fill="#56565c" clip-path="url(#b-dk)"/>' + layer('b-cm', 'b-dk') +
        `<path d="${eng}" fill="none" stroke="${ROSE}" stroke-width="1.5" opacity="0.8"/>` +
        `<g fill="none" stroke="${ROSE}" stroke-width="2" opacity="0.5"><path d="M400 140L660 400L400 660L140 400Z"/><path d="M250 250H550V550H250Z"/><path d="M400 230L570 400L400 570L230 400Z"/></g>` +
        `<path d="${GRID}" stroke="${ROSE}" stroke-width="1.3" opacity="0.55"/>`
    );
  }

  function deco() {
    const GOLD = '#d4b673';
    let art = '';
    DARK.forEach(({ x, y }, k) => {
      art += `M${x + 5} ${y + 5}h90v90h-90z`;
      if (k % 2 === 0) {
        // Sunburst fan rising from the bottom edge.
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI * (0.12 + (0.76 * i) / 8);
          art += `M${x + 50} ${y + 95}L${r1(x + 50 - Math.cos(a) * 80)} ${r1(y + 95 - Math.sin(a) * 80)}`;
        }
        art += `M${x + 25} ${y + 95}A25 25 0 0 1 ${x + 75} ${y + 95}M${x + 12} ${y + 95}A38 38 0 0 1 ${x + 88} ${y + 95}`;
      } else {
        // Nested chevrons with a centre spine.
        for (const off of [18, 34, 50, 66]) art += `M${x + 12} ${y + off}L${x + 50} ${y + off + 22}L${x + 88} ${y + off}`;
        art += `M${x + 50} ${y + 8}V${y + 92}`;
      }
    });
    const defs =
      clips() + sheen(0.1) +
      '<linearGradient id="b-cp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e8cf"/><stop offset="1" stop-color="#e6d6b2"/></linearGradient>';
    return svg(
      defs,
      '<rect width="800" height="800" fill="url(#b-cp)"/>' +
        '<rect width="800" height="800" fill="#121212" clip-path="url(#b-dk)"/>' +
        `<path d="${art}" fill="none" stroke="${GOLD}" stroke-width="1.5" opacity="0.9" clip-path="url(#b-dk)"/>` +
        `<path d="${GRID}" stroke="${GOLD}" stroke-width="1.6" opacity="0.75"/>`
    );
  }

  // ---- frames (viewBox -32 -32 1064 1064; board occupies 0..1000) --------------------
  const BAND = 'M-32 -32H1032V1032H-32Z M0 0V1000H1000V0Z';
  const ring = (inset, stroke, w, op) =>
    `<rect x="${-32 + inset}" y="${-32 + inset}" width="${1064 - 2 * inset}" height="${1064 - 2 * inset}" fill="none" stroke="${stroke}" stroke-width="${w}"${op != null ? ` opacity="${op}"` : ''}/>`;
  const corners = (g) => [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 500 500)">${g}</g>`).join('');
  const frameSVG = (defs, body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 1064 1064" preserveAspectRatio="none"><defs>${defs}</defs>${body}</svg>`;
  const woodGrain = (id, color, seed) => noiseFilter(id, { freq: '0.002 0.06', oct: 3, seed, color, aR: 0.7, a0: 0, bands: '0 1 0 1 0 1 0 1 0' });
  // Vertical-grain variant for the left/right sides of the frame.
  const woodGrainV = (id, color, seed) => noiseFilter(id, { freq: '0.06 0.002', oct: 3, seed, color, aR: 0.7, a0: 0, bands: '0 1 0 1 0 1 0 1 0' });
  const woodBand = (base, dark, seed) =>
    `<path d="${BAND}" fill="${base}" fill-rule="evenodd"/>` +
    `<g clip-path="url(#f-band)"><rect x="-32" y="-32" width="1064" height="1064" filter="url(#f-wh)" clip-path="url(#f-tb)"/><rect x="-32" y="-32" width="1064" height="1064" filter="url(#f-wv)" clip-path="url(#f-lr)"/></g>`;
  const woodDefs = (dark, seed) =>
    `<clipPath id="f-band"><path d="${BAND}" clip-rule="evenodd"/></clipPath>` +
    '<clipPath id="f-tb"><path d="M-32 -32H1032L1000 0H0ZM-32 1032H1032L1000 1000H0Z"/></clipPath>' +
    '<clipPath id="f-lr"><path d="M-32 -32L0 0V1000L-32 1032ZM1032 -32L1000 0V1000L1032 1032Z"/></clipPath>' +
    woodGrain('f-wh', dark, seed) + woodGrainV('f-wv', dark, seed + 1);
  const mitres = (stroke, op) => `<path d="M-32 -32L0 0M1032 -32L1000 0M1032 1032L1000 1000M-32 1032L0 1000" stroke="${stroke}" stroke-width="1" opacity="${op}"/>`;

  const FRAMES = {
    walnut: () =>
      frameSVG(woodDefs('#2a1209', 3), woodBand('#6e3b22', '#2a1209', 3) + mitres('#2a1209', 0.5) + ring(26, '#d8b66e', 3.5) + ring(3, '#d8b66e', 1.6, 0.7)),
    lapis: () => {
      const GOLD = '#d9b968';
      const orn = `<path d="${star4(-16, -16, 13, 0.18)}" fill="${GOLD}"/><path d="M-28 30Q-28 -28 30 -28M-22 60Q-22 -22 60 -22" fill="none" stroke="${GOLD}" stroke-width="1.6"/><circle cx="-16" cy="-16" r="3" fill="#1a2760"/>`;
      return frameSVG(
        noiseFilter('f-fl', { freq: '0.9', oct: 1, seed: 3, color: '#e8c873', aR: 9, a0: -7.2 }),
        `<path d="${BAND}" fill="#172456" fill-rule="evenodd"/>` +
          `<rect x="-32" y="-32" width="1064" height="1064" filter="url(#f-fl)" clip-path="url(#f-c)"/><clipPath id="f-c"><path d="${BAND}" clip-rule="evenodd"/></clipPath>` +
          ring(27, GOLD, 3) + ring(4, GOLD, 1.4, 0.8) + corners(orn)
      );
    },
    lacquer: () => {
      const GOLD = '#d6b25e';
      const bracket = `<path d="M-30 64V-30H64V-21H-21V64Z" fill="${GOLD}"/><path d="M-30 -30L-21 -21" stroke="#8a6d2c" stroke-width="1"/>`;
      return frameSVG(
        '<linearGradient id="f-lq" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2a2c"/><stop offset="0.5" stop-color="#0a0a0b"/><stop offset="1" stop-color="#1a1a1b"/></linearGradient>',
        `<path d="${BAND}" fill="url(#f-lq)" fill-rule="evenodd"/>` + ring(28, GOLD, 2.5) + ring(10, GOLD, 1, 0.6) + corners(bracket)
      );
    },
    burl: () => {
      const plate =
        '<path d="M-32 -32H52L40 -20H-20V40L-32 52Z" fill="url(#f-br)"/>' +
        '<path d="M-32 -32H52L40 -20H-20V40L-32 52Z" fill="none" stroke="#6d5320" stroke-width="1.2"/>' +
        '<circle cx="-22" cy="-22" r="3" fill="#6d5320"/>';
      return frameSVG(
        woodDefs('#0e0604', 9) +
          '<linearGradient id="f-br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d58c"/><stop offset="0.5" stop-color="#c9a14f"/><stop offset="1" stop-color="#8a6a2a"/></linearGradient>',
        woodBand('#2f1a0f', '#0e0604', 9) + mitres('#0e0604', 0.6) + ring(29, '#c9a14f', 2.5) + corners(plate)
      );
    },
    blush: () => {
      const ROSE = '#c99383';
      return frameSVG(
        noiseFilter('f-bv', { type: 'turbulence', freq: '0.006 0.012', oct: 4, seed: 8, color: '#c08f84', aR: -4, a0: 0.42 }) +
          `<clipPath id="f-c"><path d="${BAND}" clip-rule="evenodd"/></clipPath>`,
        `<path d="${BAND}" fill="#ead2ca" fill-rule="evenodd"/><rect x="-32" y="-32" width="1064" height="1064" filter="url(#f-bv)" clip-path="url(#f-c)"/>` +
          ring(27, ROSE, 3) + ring(3, ROSE, 1.6) + ring(12, ROSE, 0.8, 0.6)
      );
    },
    deco: () => {
      const GOLD = '#d4b673';
      const step = `<path d="M-30 -30H22V-22H-22V22H-30Z M-16 -16H10V-10H-10V10H-16Z" fill="${GOLD}"/>`;
      return frameSVG('', `<path d="${BAND}" fill="#0d0d0d" fill-rule="evenodd"/>` + ring(28, GOLD, 2.2) + ring(23, GOLD, 1) + ring(9, GOLD, 1) + ring(4, GOLD, 2.2) + corners(step));
    },
  };

  // ---- themes ----------------------------------------------------------------------
  const add = (id, t) => (SC.COLLECTION_THEMES[id] = t);
  SC.COLLECTION_THEMES = {};
  const common = (hl, edge) => ({ highlight: hl, highlightEdge: edge });

  add('malachite', Object.assign({
    name: 'Malachite & Calacatta', render: malachite, frameSVG: FRAMES.walnut,
    light: '#f5f0e6', dark: ['#2a7556', '#174a37'], frame: '#d8b66e', frameDark: '#6e3b22',
    coordOnLight: '#8a6f3c', coordOnDark: '#e9d39a', accent: { w: '#f3dc9c', b: '#6fe0a8' },
    fx: { gems: ['#1f6b4c', '#2f8a63', '#4fb488', '#0f3d2b', '#8fe0bb'] },
  }, common('rgba(214,180,96,0.45)', 'rgba(222,190,110,0.95)')));
  add('lapis', Object.assign({
    name: 'Celestial Lapis & Pearl', render: lapis, frameSVG: FRAMES.lapis,
    light: '#eceef3', dark: ['#223577', '#223577'], frame: '#d9b968', frameDark: '#172456',
    coordOnLight: '#3a4a86', coordOnDark: '#e9d39a', accent: { w: '#f4e3ad', b: '#9fb8ff' },
    fx: { stars: ['#f4e3ad', '#ffffff', '#c9d6ff', '#d9b968'], gems: ['#223577', '#2e4596', '#4d68c4', '#f4e3ad'] },
  }, common('rgba(222,192,110,0.42)', 'rgba(230,200,120,0.95)')));
  add('lacquer', Object.assign({
    name: 'Black Lacquer & Gold', render: lacquer, frameSVG: FRAMES.lacquer,
    light: '#efe2c2', dark: ['#1a1a1b', '#0b0b0c'], frame: '#d6b25e', frameDark: '#0a0a0b',
    coordOnLight: '#6e5a2e', coordOnDark: '#d6b25e', accent: { w: '#ffe7a6', b: '#e0b04f' },
    fx: { confetti: ['#d6b25e', '#f2d58a', '#fff0c4', '#a8862f', '#1a1a1b'] },
  }, common('rgba(214,178,94,0.45)', 'rgba(224,188,104,0.95)')));
  add('burl', Object.assign({
    name: 'Burl Wood & Brass', render: burl, frameSVG: FRAMES.burl,
    light: '#d99b52', dark: ['#5a2a17', '#5a2a17'], frame: '#c9a14f', frameDark: '#2f1a0f',
    coordOnLight: '#4a2410', coordOnDark: '#f0d58c', accent: { w: '#ffd890', b: '#ffb070' },
    fx: { wood: ['#d99b52', '#b8742f', '#8a4a22', '#5a2a17', '#e8b673'], fireworks: ['#ffd890', '#ffb070', '#c9a14f', '#ffe9b8'] },
  }, common('rgba(240,213,140,0.45)', 'rgba(240,213,140,0.95)')));
  add('blush', Object.assign({
    name: 'Blush Alabaster & Rose Gold', render: blush, frameSVG: FRAMES.blush,
    light: '#f4e0da', dark: ['#56565c', '#56565c'], frame: '#c99383', frameDark: '#ead2ca',
    coordOnLight: '#9a6a5e', coordOnDark: '#f3d6cc', accent: { w: '#ffd9cc', b: '#f2a7b8' },
    fx: { petals: ['#e88fa3', '#f2a7b8', '#d8707f', '#f6c9cf', '#c99383'], confetti: ['#c99383', '#f2a7b8', '#ffe3dc', '#f4e0da', '#e8b0a2'] },
  }, common('rgba(214,150,130,0.42)', 'rgba(222,165,145,0.95)')));
  add('deco', Object.assign({
    name: 'Art Deco Noir & Champagne', render: deco, frameSVG: FRAMES.deco,
    light: '#f0e5cc', dark: ['#121212', '#121212'], frame: '#d4b673', frameDark: '#0d0d0d',
    coordOnLight: '#7a6538', coordOnDark: '#d4b673', accent: { w: '#fbe7b5', b: '#e7c77e' },
    fx: { confetti: ['#d4b673', '#fbe7b5', '#f0e5cc', '#121212', '#e7c77e'] },
  }, common('rgba(212,182,115,0.45)', 'rgba(222,192,125,0.95)')));

  /** Board + frame in one SVG (for thumbnails). */
  SC.framedBoardSVG = function (id) {
    const t = SC.boardTheme(id);
    const board = SC.boardSVG(id).replace('<svg ', '<svg x="0" y="0" width="1000" height="1000" ');
    if (!t.frameSVG) return SC.boardSVG(id);
    const frame = t.frameSVG().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 1064 1064">${board}${frame}</svg>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
