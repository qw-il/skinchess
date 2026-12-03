/* SkinChess — builds the CSS that re-skins chess.com boards (pieces are left as chess.com draws them). */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // chess.com renders boards as <wc-chess-board class="board"> (older pages: <chess-board>).
  const B = ':is(wc-chess-board, chess-board, .board)';

  SC.buildCSS = function (settings) {
    if (!settings.enabled) return '';
    const t = SC.boardTheme(settings.boardTheme);
    const boardUri = SC.svgDataUri(SC.boardSVG(settings.boardTheme));
    let css = '/* SkinChess */\n';
    css += `${B}{background-image:url("${boardUri}") !important;background-size:100% 100% !important;background-color:${t.dark} !important;}\n`;
    if (settings.boardFrame && t.frameSVG) {
      // Ornamental frame image in a layer just outside the board (the centre is transparent).
      const frameUri = SC.svgDataUri(t.frameSVG());
      css += `${B}{box-shadow:0 18px 48px rgba(0,0,0,0.5) !important;}\n`;
      css += `${B}::after{content:'' !important;position:absolute !important;inset:-3.2% !important;background:url("${frameUri}") center/100% 100% no-repeat !important;pointer-events:none !important;z-index:1 !important;display:block !important;}\n`;
    } else if (settings.boardFrame) {
      // Metal frame drawn outside the board so it never covers squares.
      css += `${B}{box-shadow:0 0 0 2px ${t.frame},0 0 0 9px ${t.frameDark},0 0 0 11px ${t.frame},0 14px 40px rgba(0,0,0,0.45) !important;border-radius:2px;}\n`;
    }
    css += `${B} .coordinates .coordinate-light, ${B} .coordinate-light{fill:${t.coordOnLight} !important;color:${t.coordOnLight} !important;}\n`;
    css += `${B} .coordinates .coordinate-dark, ${B} .coordinate-dark{fill:${t.coordOnDark} !important;color:${t.coordOnDark} !important;}\n`;
    if (!settings.showCoordinates) css += `${B} .coordinates{display:none !important;}\n`;
    if (settings.highlightStyle === 'theme') {
      css += `${B} .highlight{background-color:${t.highlight} !important;opacity:1 !important;box-shadow:inset 0 0 0 2px ${t.highlightEdge};}\n`;
      css += `${B} .hint{background-color:${t.highlightEdge} !important;opacity:0.7 !important;}\n`;
      css += `${B} .capture-hint{border-color:${t.highlightEdge} !important;opacity:0.85 !important;}\n`;
    }
    if (settings.pieceTint) {
      // Filters live in an inline <svg id="skinchess-filters"> (see SC.pieceFilterSVG) injected by the runtime.
      css += `${B} .piece:is(.wp,.wn,.wb,.wr,.wq,.wk){filter:url(#skinchess-pw) !important;}\n`;
      css += `${B} .piece:is(.bp,.bn,.bb,.br,.bq,.bk){filter:url(#skinchess-pb) !important;}\n`;
    }
    return css;
  };

  const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3));

  function pieceFilter(id, tones, outline) {
    const ch = [[], [], []];
    for (const tone of tones) rgb(tone).forEach((v, i) => ch[i].push(v));
    const L = '0.2126 0.7152 0.0722 0 0';
    return (
      `<filter id="${id}" x="-15%" y="-15%" width="130%" height="135%" color-interpolation-filters="sRGB">` +
      // Brightness -> theme tones (gradient map); alpha untouched.
      `<feColorMatrix in="SourceGraphic" type="matrix" values="${L} ${L} ${L} 0 0 0 1 0" result="lum"/>` +
      `<feComponentTransfer in="lum" result="tone"><feFuncR type="table" tableValues="${ch[0].join(' ')}"/>` +
      `<feFuncG type="table" tableValues="${ch[1].join(' ')}"/><feFuncB type="table" tableValues="${ch[2].join(' ')}"/></feComponentTransfer>` +
      // Thin rim in the outline colour so the piece reads on light and dark squares alike.
      `<feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="fat"/>` +
      `<feFlood flood-color="${outline}" flood-opacity="0.95"/><feComposite in2="fat" operator="in" result="rim"/>` +
      `<feGaussianBlur in="SourceAlpha" stdDeviation="1.6"/><feOffset dy="1.6" result="sb"/>` +
      `<feFlood flood-color="#000" flood-opacity="0.35"/><feComposite in2="sb" operator="in" result="shadow"/>` +
      `<feMerge><feMergeNode in="shadow"/><feMergeNode in="rim"/><feMergeNode in="tone"/></feMerge></filter>`
    );
  }

  /** Inline SVG holding the white / black piece filters for the current theme. */
  SC.pieceFilterSVG = function (settings) {
    const p = SC.pieceTones(settings.boardTheme);
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">' +
      `<defs>${pieceFilter('skinchess-pw', p.w, p.outline.w)}${pieceFilter('skinchess-pb', p.b, p.outline.b)}</defs></svg>`
    );
  };
})(typeof window !== 'undefined' ? window : globalThis);
