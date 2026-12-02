/* SkinChess — procedurally generated SVG board themes. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  const THEMES = {
    walnut: { name: 'Walnut', light: '#e2c79c', dark: '#8a5a32', texture: 'wood', highlight: 'rgba(255,210,80,0.55)' },
    maple: { name: 'Maple', light: '#f4e4c3', dark: '#c38c55', texture: 'wood', highlight: 'rgba(255,190,60,0.5)' },
    marble: { name: 'Marble', light: '#efece7', dark: '#8d929c', texture: 'marble', highlight: 'rgba(120,180,255,0.5)' },
    obsidian: { name: 'Obsidian', light: '#4a4a52', dark: '#1f1f25', texture: 'marble', highlight: 'rgba(160,110,255,0.55)' },
    ocean: { name: 'Ocean', light: '#d7e8f3', dark: '#3d6d9c', texture: 'noise', highlight: 'rgba(60,230,210,0.5)' },
    forest: { name: 'Forest', light: '#e7ecc8', dark: '#5b8a48', texture: 'noise', highlight: 'rgba(255,235,90,0.55)' },
    sakura: { name: 'Sakura', light: '#fdebf1', dark: '#d98ba7', texture: 'noise', highlight: 'rgba(255,120,170,0.5)' },
    midnight: { name: 'Midnight', light: '#6d72a3', dark: '#2b2e55', texture: 'noise', highlight: 'rgba(255,200,90,0.5)' },
    ice: { name: 'Glacier', light: '#f1fbff', dark: '#9cd2ea', texture: 'ice', highlight: 'rgba(80,160,255,0.45)' },
    neon: { name: 'Neon Grid', light: '#181833', dark: '#0c0c1c', texture: 'grid', gridColor: '#ff3fd2', gridColor2: '#3ff8ff', highlight: 'rgba(63,248,255,0.4)', coordOnLight: '#ff7be3', coordOnDark: '#3ff8ff' },
    pixel: { name: 'Pixel Slate', light: '#b9c3d3', dark: '#7a87a2', texture: 'bevel', highlight: 'rgba(255,212,94,0.55)' },
    custom: { name: 'Custom', light: '#e8dcc4', dark: '#7a5a3c', texture: 'none', highlight: 'rgba(255,220,90,0.5)' },
  };

  function darkSquaresPath() {
    let d = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) d += `M${c * 100} ${r * 100}h100v100h-100z`;
    return d;
  }
  const DARK_PATH = darkSquaresPath();

  function textureLayer(t) {
    switch (t) {
      case 'wood':
        return {
          defs:
            '<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.09" numOctaves="3" seed="4"/>' +
            '<feColorMatrix values="0 0 0 0 0.18  0 0 0 0 0.09  0 0 0 0 0.02  1.6 0 0 0 -0.55"/></filter>' +
            '<filter id="t2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.07" numOctaves="2" seed="21"/>' +
            '<feColorMatrix values="0 0 0 0 1  0 0 0 0 0.92  0 0 0 0 0.8  1.8 0 0 0 -0.8"/></filter>',
          layer: '<rect width="800" height="800" filter="url(#t)" opacity="0.55"/><rect width="800" height="800" filter="url(#t2)" opacity="0.35"/>',
        };
      case 'marble':
        return {
          defs:
            '<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.011" numOctaves="4" seed="11"/>' +
            '<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2.4 0 0 0 0.62"/></filter>',
          layer: '<rect width="800" height="800" filter="url(#t)" opacity="0.6"/>',
        };
      case 'noise':
        return {
          defs:
            '<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/>' +
            '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 -0.35"/></filter>',
          layer: '<rect width="800" height="800" filter="url(#t)" opacity="0.35"/>',
        };
      case 'ice':
        return {
          defs:
            '<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.004" numOctaves="3" seed="9"/>' +
            '<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2 0 0 0 -0.75"/></filter>' +
            '<linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.25"/></linearGradient>',
          layer: '<rect width="800" height="800" filter="url(#t)" opacity="0.7"/><rect width="800" height="800" fill="url(#sh)"/>',
        };
      case 'bevel': {
        // Chunky pixel-art bevel: lit top/left edge, shaded bottom/right edge on every square.
        let lit = '';
        let shade = '';
        for (let r = 0; r < 8; r++)
          for (let c = 0; c < 8; c++) {
            const x = c * 100;
            const y = r * 100;
            lit += `M${x} ${y}h100v8h-92v92h-8z`;
            shade += `M${x + 100} ${y + 100}h-100v-8h92v-92h8z`;
          }
        return { defs: '', layer: `<path d="${lit}" fill="#fff" opacity="0.28"/><path d="${shade}" fill="#1c1a2c" opacity="0.22"/>` };
      }
      default:
        return { defs: '', layer: '' };
    }
  }

  function resolveTheme(themeId, settings) {
    const base = THEMES[themeId] || THEMES.walnut;
    if (themeId === 'custom' && settings) {
      return Object.assign({}, base, { light: settings.customLight || base.light, dark: settings.customDark || base.dark });
    }
    return base;
  }

  function boardSVG(themeId, settings) {
    const t = resolveTheme(themeId, settings);
    const tex = textureLayer(t.texture);
    let grid = '';
    if (t.texture === 'grid') {
      let lines = '';
      for (let i = 0; i <= 8; i++) lines += `M${i * 100} 0V800M0 ${i * 100}H800`;
      grid =
        `<defs><filter id="gl" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
        `<linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.gridColor}"/><stop offset="1" stop-color="${t.gridColor2}"/></linearGradient></defs>` +
        `<path d="${lines}" stroke="url(#gg)" stroke-width="3" fill="none" filter="url(#gl)" opacity="0.9"/>`;
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="none">` +
      (tex.defs ? `<defs>${tex.defs}</defs>` : '') +
      `<rect width="800" height="800" fill="${t.light}"/><path d="${DARK_PATH}" fill="${t.dark}"/>` +
      tex.layer +
      grid +
      `</svg>`
    );
  }

  SC.BOARD_THEMES = THEMES;
  SC.boardSVG = boardSVG;
  SC.resolveBoardTheme = resolveTheme;
})(typeof window !== 'undefined' ? window : globalThis);
