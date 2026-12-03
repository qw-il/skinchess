/* SkinChess — "Faceted Slate" board: near-white light squares, slate dark squares engraved
 * with a faceted line pattern, a soft top-down sheen, and gold accents. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  SC.BOARD = Object.freeze({
    name: 'Faceted Slate',
    light: '#eef0ef',
    dark: '#6f777c',
    highlight: 'rgba(230,196,112,0.42)',
    highlightEdge: 'rgba(233,203,128,0.95)',
    coordOnLight: '#8f8566',
    coordOnDark: '#efe6c6',
    frame: '#b9ad86',
    frameDark: '#8d8468',
    // Effect colours for white / black moves (gold and pale jade, to suit the board).
    accent: { w: '#f1dca0', b: '#8fe0b8' },
  });

  function boardSVG() {
    const t = SC.BOARD;
    let dark = '';
    let facets = '';
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 0) continue;
        const x = c * 100;
        const y = r * 100;
        dark += `M${x} ${y}h100v100h-100z`;
        // Diagonals + diamond through the edge midpoints + centre cross.
        facets += `M${x} ${y}L${x + 100} ${y + 100}M${x + 100} ${y}L${x} ${y + 100}`;
        facets += `M${x + 50} ${y}L${x + 100} ${y + 50}L${x + 50} ${y + 100}L${x} ${y + 50}Z`;
        facets += `M${x + 50} ${y}V${y + 100}M${x} ${y + 50}H${x + 100}`;
      }
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="none">' +
      '<defs><linearGradient id="sh" x1="0" y1="0" x2="0.4" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity="0.16"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity="0.08"/></linearGradient>' +
      '<linearGradient id="dk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b8388"/><stop offset="1" stop-color="#636a6f"/></linearGradient></defs>' +
      `<rect width="800" height="800" fill="${t.light}"/>` +
      `<path d="${dark}" fill="url(#dk)"/>` +
      `<path d="${facets}" stroke="#ffffff" stroke-opacity="0.13" stroke-width="2" fill="none"/>` +
      '<rect width="800" height="800" fill="url(#sh)"/>' +
      '</svg>'
    );
  }

  SC.boardSVG = boardSVG;
  SC.accentFor = (color) => SC.BOARD.accent[color] || SC.BOARD.accent.w;
})(typeof window !== 'undefined' ? window : globalThis);
