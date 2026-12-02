/* SkinChess — builds the CSS that re-skins chess.com boards and pieces. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  // chess.com renders boards as <wc-chess-board class="board"> (older pages: <chess-board>).
  const B = ':is(wc-chess-board, chess-board, .board)';

  function piecesCSS(settings) {
    let css = '';
    for (const color of ['w', 'b']) {
      for (const type of SC.PIECE_TYPES) {
        const uri = SC.svgDataUri(SC.pieceSVG(settings.pieceSet, color, type));
        const code = color + type;
        css +=
          `${B} .piece.${code}, .promotion-piece.${code}, .promotion-window .${code}` +
          `{background-image:url("${uri}") !important;}\n`;
      }
    }
    return css;
  }

  function sideSelector(color) {
    return SC.PIECE_TYPES.map((t) => `${B} .piece.${color}${t}`).join(',');
  }

  function auraCSS(settings) {
    const aw = SC.pieceAccent(settings.pieceSet, 'w');
    const ab = SC.pieceAccent(settings.pieceSet, 'b');
    switch (settings.pieceAura) {
      case 'shadow':
        return `${B} .piece{filter:drop-shadow(0 3px 2px rgba(0,0,0,0.45));}\n`;
      case 'glow':
        return (
          `${sideSelector('w')}{filter:drop-shadow(0 0 4px ${aw}) drop-shadow(0 2px 1px rgba(0,0,0,.35));}\n` +
          `${sideSelector('b')}{filter:drop-shadow(0 0 4px ${ab}) drop-shadow(0 2px 1px rgba(0,0,0,.35));}\n`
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
    const theme = SC.resolveBoardTheme(settings.boardTheme, settings);
    const boardUri = SC.svgDataUri(SC.boardSVG(settings.boardTheme, settings));
    let css = '/* SkinChess */\n';
    css += `${B}{background-image:url("${boardUri}") !important;background-size:100% 100% !important;background-color:${theme.dark} !important;}\n`;
    // Coordinates: light squares get dark text and vice-versa.
    const onLight = theme.coordOnLight || theme.dark;
    const onDark = theme.coordOnDark || theme.light;
    css += `${B} .coordinates .coordinate-light, ${B} .coordinate-light{fill:${onLight} !important;color:${onLight} !important;}\n`;
    css += `${B} .coordinates .coordinate-dark, ${B} .coordinate-dark{fill:${onDark} !important;color:${onDark} !important;}\n`;
    // A faint halo keeps coordinates legible on any texture.
    css += `${B} .coordinates text{paint-order:stroke;stroke:rgba(0,0,0,0.18);stroke-width:0.3px;}\n`;
    if (!settings.showCoordinates) css += `${B} .coordinates{display:none !important;}\n`;
    if (settings.highlightStyle === 'theme') {
      css += `${B} .highlight{background-color:${theme.highlight} !important;opacity:1 !important;}\n`;
      css += `${B} .hint{background-color:${theme.highlight} !important;opacity:0.8 !important;}\n`;
      css += `${B} .capture-hint{border-color:${theme.highlight} !important;opacity:0.9 !important;}\n`;
    }
    css += piecesCSS(settings);
    css += auraCSS(settings);
    return css;
  };
})(typeof window !== 'undefined' ? window : globalThis);
