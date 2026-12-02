/* SkinChess — "Emerald & Crystal" faceted piece set (original vector art).
 *
 * Most pieces are defined as a lathe profile: a list of [y, halfWidth] points (100x100 box,
 * ground at y=95). Each profile segment is rendered as the visible faces of an octagonal
 * prism/frustum, shaded by face orientation (light from the upper left) and by slope, with
 * long faces split into triangular sub-facets. Ornaments (cross, crown, merlons, mitre slit)
 * and the low-poly knight are hand-authored polygons. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // ---- Materials ------------------------------------------------------------
  const MATERIALS = {
    // White side: frosted crystal with a faint mint tint.
    w: {
      ramp: ['#76a196', '#a3cfc2', '#c9eadf', '#e5f7f0', '#fbfffd'],
      outline: '#5b7c76',
      edge: 'rgba(255,255,255,0.6)',
      glint: '#ffffff',
      accent: '#dcfaf1',
    },
    // Black side: deep faceted emerald.
    b: {
      ramp: ['#03200f', '#08442a', '#11693c', '#249352', '#7fdc9e'],
      outline: '#08291a',
      edge: 'rgba(170,255,205,0.30)',
      glint: '#d8ffe7',
      accent: '#3ddc84',
    },
  };

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function shade(mat, L) {
    L = Math.max(0, Math.min(1, L));
    const r = mat.ramp;
    const pos = L * (r.length - 1);
    const i = Math.min(r.length - 2, Math.floor(pos));
    const t = pos - i;
    const a = hex(r[i]);
    const b = hex(r[i + 1]);
    return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  const f1 = (n) => Math.round(n * 10) / 10;
  const pts = (arr) => arr.map(([x, y]) => `${f1(x)},${f1(y)}`).join(' ');

  // Visible face boundaries of a front-facing octagon (sin 22.5°, sin 67.5°) and face lightness.
  const K = [-1, -0.924, -0.383, 0.383, 0.924, 1];
  const FACE_L = [0.72, 0.86, 0.6, 0.38, 0.22];

  function lathe(mat, profile) {
    const cx = 50;
    let faces = '';
    let edges = '';
    let longest = null;
    for (let s = 0; s < profile.length - 1; s++) {
      const [y0, h0] = profile[s];
      const [y1, h1] = profile[s + 1];
      const dy = y1 - y0;
      if (dy <= 0.05) continue;
      const slope = Math.max(-0.3, Math.min(0.3, ((h1 - h0) / dy) * 0.4));
      for (let f = 0; f < 5; f++) {
        const q = [
          [cx + K[f] * h0, y0],
          [cx + K[f + 1] * h0, y0],
          [cx + K[f + 1] * h1, y1],
          [cx + K[f] * h1, y1],
        ];
        const L = FACE_L[f] + slope;
        if (dy >= 4 && f >= 1 && f <= 3) {
          // Split long faces into two triangles for a cut-gem look; alternate the diagonal.
          const flip = (s + f) % 2 === 0;
          const tA = flip ? [q[0], q[1], q[2]] : [q[0], q[1], q[3]];
          const tB = flip ? [q[0], q[2], q[3]] : [q[1], q[2], q[3]];
          faces += `<polygon points="${pts(tA)}" fill="${shade(mat, L + 0.1)}"/>`;
          faces += `<polygon points="${pts(tB)}" fill="${shade(mat, L - 0.08)}"/>`;
          edges += `M${pts(flip ? [q[0], q[2]] : [q[1], q[3]]).replace(' ', 'L')}`;
        } else {
          faces += `<polygon points="${pts(q)}" fill="${shade(mat, L)}"/>`;
        }
      }
      for (let f = 1; f < 5; f++) edges += `M${f1(cx + K[f] * h0)} ${f1(y0)}L${f1(cx + K[f] * h1)} ${f1(y1)}`;
      edges += `M${f1(cx - h1)} ${f1(y1)}H${f1(cx + h1)}`;
      if (!longest || dy > longest.dy) longest = { dy, y0, y1, h0, h1 };
    }
    // Long glint along the left-front edge of the tallest segment.
    let glint = '';
    if (longest && longest.dy > 12) {
      const x0 = cx - 0.383 * longest.h0 + 1.3;
      const x1 = cx - 0.383 * longest.h1 + 1.3;
      glint = `<line x1="${f1(x0)}" y1="${f1(longest.y0 + 3)}" x2="${f1(x1)}" y2="${f1(longest.y1 - 4)}" stroke="${mat.glint}" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>`;
    }
    const left = profile.map(([y, h]) => [cx - h, y]);
    const right = profile.slice().reverse().map(([y, h]) => [cx + h, y]);
    return {
      body: faces + `<path d="${edges}" stroke="${mat.edge}" stroke-width="0.5" fill="none"/>` + glint,
      outline: `<polygon points="${pts(left.concat(right))}"/>`,
    };
  }

  /** Shade a flat polygon by the horizontal position of its centroid (left = lit). */
  function flatFacet(mat, poly, bias) {
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
    const L = 0.85 - ((cx - 30) / 40) * 0.6 + (bias || 0);
    return `<polygon points="${pts(poly)}" fill="${shade(mat, L)}" stroke="${mat.edge}" stroke-width="0.4"/>`;
  }

  // ---- Geometry -----------------------------------------------------------------
  const BASE_TALL = [[71, 20.5], [73.5, 20.5], [74.5, 19], [75, 22.5], [80, 25], [86, 30.5], [91.5, 31], [95, 27]];
  const BASE_MID = [[71, 19], [73.5, 19], [74.5, 17.5], [75, 21], [80, 23.5], [86, 29], [91.5, 29.5], [95, 26]];
  // Double collar ring under the head.
  const collar = (y, hw) => [[y, hw + 2.5], [y + 2.5, hw + 2.5], [y + 3.5, hw], [y + 4, hw + 3.5], [y + 6.5, hw + 3.5], [y + 8, hw - 1]];

  const PROFILES = {
    k: [[15, 7], [19, 17], [21, 18], [33, 12], ...collar(33, 12), [71, 17], ...BASE_TALL],
    q: [[9, 2], [10.5, 4], [13, 4], [14.5, 2.5], [15, 5], [19, 11], [24, 15.5], [26.5, 18], [34, 12], ...collar(34, 12), [71, 17], ...BASE_TALL],
    b: [[13, 2], [14.5, 3.5], [17, 3.5], [18.5, 2], [19, 4], [27, 11.5], [33, 13], [38, 10], ...collar(38, 10), [71, 16], ...BASE_MID],
    r: [[17, 16], [25, 16], [27, 12.5], [29, 12], [82, 23], [83.5, 25.5], [88, 27.5], [92, 27.5], [95, 25]],
    p: [[24, 8], [29, 13.5], [38.5, 6.5], [39.5, 8], [82, 19.5], [84, 22], [88.5, 23.5], [92, 23.5], [95, 21]],
    n: [[66, 17.5], [66, 20.5], [68.5, 20.5], [69.5, 18], [70, 21], [72.5, 21], [73.5, 19], [74, 22.5], [80, 25], [86, 30.5], [91.5, 31], [95, 27]],
  };

  function ornaments(type, mat) {
    let fill = '';
    let outline = '';
    let detail = '';
    if (type === 'k') {
      // Cross pattée: flared arms, lit left half / shaded right half.
      const cross = [[47.5, 15.5], [47.8, 9.6], [42.6, 10.6], [42.6, 4.4], [47.8, 5.4], [46.8, 1.2], [53.2, 1.2], [52.2, 5.4], [57.4, 4.4], [57.4, 10.6], [52.2, 9.6], [52.5, 15.5]];
      fill += `<polygon points="${pts(cross)}" fill="${shade(mat, 0.68)}"/>`;
      fill += `<polygon points="50,1.2 53.2,1.2 52.2,5.4 57.4,4.4 57.4,10.6 52.2,9.6 52.5,15.5 50,15.5" fill="${shade(mat, 0.42)}"/>`;
      outline += `<polygon points="${pts(cross)}"/>`;
    } else if (type === 'q') {
      // Five-point zigzag crown band in front of the dome.
      const tipsX = [31.5, 40.5, 50, 59.5, 68.5];
      const tipY = [14.5, 17.5, 18.5, 17.5, 14.5];
      const valY = 24;
      const band = [[32, 28.5]];
      tipsX.forEach((x, i) => {
        band.push([x, tipY[i]]);
        if (i < tipsX.length - 1) band.push([(x + tipsX[i + 1]) / 2, valY]);
      });
      band.push([68, 28.5], [50, 30]);
      fill += `<polygon points="${pts(band)}" fill="${shade(mat, 0.55)}"/>`;
      for (let i = 0; i < tipsX.length; i++) {
        const lx = i ? (tipsX[i - 1] + tipsX[i]) / 2 : 32;
        const rx = i < tipsX.length - 1 ? (tipsX[i] + tipsX[i + 1]) / 2 : 68;
        const ly = i ? valY : 28.5;
        const ry = i < tipsX.length - 1 ? valY : 28.5;
        fill += flatFacet(mat, [[lx, ly], [tipsX[i], tipY[i]], [tipsX[i], 28.8]], 0.1);
        fill += flatFacet(mat, [[tipsX[i], tipY[i]], [rx, ry], [rx, 28.8], [tipsX[i], 28.8]], -0.08);
      }
      outline += `<polygon points="${pts(band)}"/>`;
    } else if (type === 'r') {
      // Merlons on top of the cap.
      for (const [x0, x1] of [[34, 41.5], [46, 54], [58.5, 66]]) {
        const m = [[x0, 17], [x0, 9.5], [x1, 9.5], [x1, 17]];
        fill += flatFacet(mat, m, 0.05);
        fill += `<polygon points="${pts([[x0, 9.5], [x1, 9.5], [x1 - 1.4, 11.4], [x0 + 1.4, 11.4]])}" fill="${shade(mat, 0.95)}"/>`;
        outline += `<polygon points="${pts(m)}"/>`;
      }
    } else if (type === 'b') {
      // Mitre slit, cut in from the upper right.
      detail += `<polygon points="54.8,17.4 58.6,19.6 51.2,30.6 48.6,29.2" fill="${mat.outline}"/>`;
    }
    return { fill, outline, detail };
  }

  // Low-poly knight head (faces left): [polygon, lightness]
  const KNIGHT_FACETS = [
    [[[14, 32], [20, 27], [30, 30], [24, 38], [16, 40], [13, 36]], 0.86],
    [[[20, 27], [36, 19], [30, 30]], 0.96],
    [[[30, 30], [36, 19], [42, 24], [40, 36], [33, 44], [22, 42], [24, 38]], 0.7],
    [[[36, 19], [42, 14], [45, 6], [49, 14], [42, 24]], 0.82],
    [[[49, 14], [55, 7], [57, 16], [50, 22], [42, 24]], 0.58],
    [[[40, 36], [42, 24], [50, 22], [52, 40], [40, 45]], 0.55],
    [[[40, 45], [52, 40], [50, 60], [36, 52]], 0.66],
    [[[36, 52], [50, 60], [46, 67], [31, 67], [31, 62]], 0.78],
    [[[50, 22], [57, 16], [62, 30], [60, 50], [50, 60], [52, 40]], 0.44],
    [[[57, 16], [66, 22], [64, 36], [62, 30]], 0.36],
    [[[66, 22], [72, 32], [74, 46], [68, 50], [64, 36]], 0.22],
    [[[62, 30], [64, 36], [68, 50], [66, 64], [60, 50]], 0.3],
    [[[68, 50], [74, 46], [72, 62], [69, 67], [64, 67], [66, 64]], 0.14],
    [[[50, 60], [60, 50], [66, 64], [64, 67], [46, 67]], 0.4],
  ];
  const KNIGHT_OUTLINE = [[31, 67], [31, 62], [36, 52], [40, 45], [33, 44], [22, 42], [16, 40], [13, 36], [14, 32], [20, 27], [36, 19], [42, 14], [45, 6], [49, 14], [55, 7], [57, 16], [66, 22], [72, 32], [74, 46], [72, 62], [69, 67]];

  function knight(mat) {
    let fill = '';
    for (const [poly, L] of KNIGHT_FACETS) fill += `<polygon points="${pts(poly)}" fill="${shade(mat, L)}" stroke="${mat.edge}" stroke-width="0.5"/>`;
    const detail =
      `<polygon points="29.5,26.4 34,23.6 37.4,24.8 33.2,27.4" fill="${mat.outline}"/>` +
      `<polygon points="16.2,34.6 18.6,34 18,36" fill="${mat.outline}" opacity="0.8"/>` +
      `<line x1="22" y1="28.6" x2="34.6" y2="21" stroke="${mat.glint}" stroke-width="0.9" stroke-linecap="round" opacity="0.75"/>`;
    return { fill, outline: `<polygon points="${pts(KNIGHT_OUTLINE)}"/>`, detail };
  }

  // Sparkle star positions per piece type: [x, y, radius]
  const SPARKLE = { k: [41, 23, 2.6], q: [41, 21.5, 2.2], b: [44, 22, 2.4], r: [41, 32, 2.6], p: [46, 28, 2.2], n: [27, 31, 2.4] };

  function sparkle(mat, [x, y, r]) {
    const s = r * 0.22;
    return `<path d="M${x} ${y - r}L${x + s} ${y - s}L${x + r} ${y}L${x + s} ${y + s}L${x} ${y + r}L${x - s} ${y + s}L${x - r} ${y}L${x - s} ${y - s}Z" fill="${mat.glint}" opacity="0.9"/>`;
  }

  function pieceSVG(color, type) {
    const mat = MATERIALS[color] || MATERIALS.w;
    const base = lathe(mat, PROFILES[type] || PROFILES.p);
    const o = type === 'n' ? knight(mat) : ornaments(type, mat);
    const stroke = (inner) => `<g fill="none" stroke="${mat.outline}" stroke-width="1.7" stroke-linejoin="round">${inner}</g>`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
      '<ellipse cx="50" cy="95.5" rx="30" ry="2.8" fill="#000" opacity="0.16"/>' +
      base.body +
      stroke(base.outline) +
      o.fill +
      stroke(o.outline) +
      o.detail +
      sparkle(mat, SPARKLE[type]) +
      `</svg>`
    );
  }

  SC.PIECE_TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
  SC.SET_NAME = 'Emerald & Crystal';
  SC.pieceSVG = pieceSVG;
  SC.pieceAccent = (color) => (MATERIALS[color] || MATERIALS.w).accent;
})(typeof window !== 'undefined' ? window : globalThis);
