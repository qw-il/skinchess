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
    return css;
  };
})(typeof window !== 'undefined' ? window : globalThis);
