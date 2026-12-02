/* SkinChess — builds the CSS that re-skins chess.com boards and pieces. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // chess.com renders boards as <wc-chess-board class="board"> (older pages: <chess-board>).
  const B = ':is(wc-chess-board, chess-board, .board)';

  function piecesCSS() {
    let css = '';
    for (const color of ['w', 'b']) {
      for (const type of SC.PIECE_TYPES) {
        const uri = SC.svgDataUri(SC.pieceSVG(color, type));
        const code = color + type;
        css += `${B} .piece.${code}, .promotion-piece.${code}, .promotion-window .${code}{background-image:url("${uri}") !important;}\n`;
      }
    }
    return css;
  }

  const sideSelector = (color) => SC.PIECE_TYPES.map((t) => `${B} .piece.${color}${t}`).join(',');

  function auraCSS(settings) {
    const aw = SC.pieceAccent('w');
    const ab = SC.pieceAccent('b');
    switch (settings.pieceAura) {
      case 'shadow':
        return `${B} .piece{filter:drop-shadow(0 3px 2px rgba(0,0,0,0.35));}\n`;
      case 'glow':
        return (
          `${sideSelector('w')}{filter:drop-shadow(0 0 4px ${aw}) drop-shadow(0 2px 1px rgba(0,0,0,.3));}\n` +
          `${sideSelector('b')}{filter:drop-shadow(0 0 4px ${ab}) drop-shadow(0 2px 1px rgba(0,0,0,.3));}\n`
        );
      case 'pulse':
        return (
          `@keyframes sc-pulse-w{0%,100%{filter:drop-shadow(0 0 1px ${aw})}50%{filter:drop-shadow(0 0 7px ${aw})}}\n` +
          `@keyframes sc-pulse-b{0%,100%{filter:drop-shadow(0 0 1px ${ab})}50%{filter:drop-shadow(0 0 7px ${ab})}}\n` +
          `${sideSelector('w')}{animation:sc-pulse-w 2.4s ease-in-out infinite;}\n` +
          `${sideSelector('b')}{animation:sc-pulse-b 2.4s ease-in-out infinite;animation-delay:-1.2s;}\n` +
          `@media (prefers-reduced-motion: reduce){${B} .piece{animation:none !important;}}\n`
        );
      default:
        return '';
    }
  }

  SC.buildCSS = function (settings) {
    if (!settings.enabled) return '';
    const t = SC.BOARD;
    const boardUri = SC.svgDataUri(SC.boardSVG());
    let css = '/* SkinChess */\n';
    css += `${B}{background-image:url("${boardUri}") !important;background-size:100% 100% !important;background-color:${t.dark} !important;}\n`;
    if (settings.boardFrame) {
      // Champagne-gold frame drawn outside the board so it never covers squares.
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
    css += piecesCSS();
    css += auraCSS(settings);
    return css;
  };
})(typeof window !== 'undefined' ? window : globalThis);
