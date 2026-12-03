/* SkinChess — a tiny board that mimics chess.com's DOM (".piece.wp.square-52"),
 * used for the popup's live preview so the real watcher + effects run against it. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

  let cssInjected = false;
  function injectCSS(doc) {
    if (cssInjected) return;
    cssInjected = true;
    let css =
      '.skinchess-preview-board{position:relative;aspect-ratio:1/1;width:100%;background-size:100% 100%;user-select:none;border-radius:4px;overflow:visible}' +
      '.skinchess-preview-board .piece{position:absolute;left:0;top:0;width:12.5%;height:12.5%;background-size:100% 100%;background-repeat:no-repeat;transition:transform .18s ease}' +
      '.skinchess-preview-board .coordinates{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
      '.skinchess-preview-board .coordinates text{font:600 2.6px system-ui,sans-serif}' +
      '.skinchess-preview-board .highlight{position:absolute;left:0;top:0;width:12.5%;height:12.5%;background-color:rgba(255,255,51,.5);opacity:.5}';
    for (let f = 1; f <= 8; f++)
      for (let r = 1; r <= 8; r++)
        css += `.skinchess-preview-board .square-${f}${r}{transform:translate(${(f - 1) * 100}%,${(8 - r) * 100}%)}`;
    // Preview-only stand-in pieces (chess.com supplies its own piece images on the real site).
    const GLYPH = { k: '\\265A', q: '\\265B', r: '\\265C', b: '\\265D', n: '\\265E', p: '\\265F' };
    css += '.skinchess-preview-board .piece{display:flex;align-items:center;justify-content:center;font-size:var(--sc-glyph,26px);line-height:1}';
    for (const [t, g] of Object.entries(GLYPH)) {
      css += `.skinchess-preview-board .piece.w${t}::after{content:'${g}';color:#fafafa;-webkit-text-stroke:1px #3a3a3a}`;
      css += `.skinchess-preview-board .piece.b${t}::after{content:'${g}';color:#2b2b2b;-webkit-text-stroke:1px #111}`;
    }
    const el = doc.createElement('style');
    el.textContent = css;
    doc.head.appendChild(el);
  }

  function coordsSVG() {
    let s = '<svg viewBox="0 0 100 100" class="coordinates">';
    for (let i = 0; i < 8; i++) {
      const rank = 8 - i;
      s += `<text x="0.75" y="${i * 12.5 + 3.5}" class="${i % 2 === 0 ? 'coordinate-light' : 'coordinate-dark'}">${rank}</text>`;
      s += `<text x="${i * 12.5 + 10}" y="99" class="${i % 2 === 0 ? 'coordinate-dark' : 'coordinate-light'}">${'abcdefgh'[i]}</text>`;
    }
    return s + '</svg>';
  }

  class MockBoard {
    constructor(container, fen) {
      const doc = container.ownerDocument;
      injectCSS(doc);
      this.el = doc.createElement('div');
      this.el.className = 'board skinchess-preview-board';
      this.el.innerHTML = coordsSVG();
      container.appendChild(this.el);
      this.setPosition(fen || START);
    }

    setPosition(fen) {
      for (const p of this.el.querySelectorAll('.piece, .highlight')) p.remove();
      const rows = fen.split(' ')[0].split('/');
      rows.forEach((row, i) => {
        let file = 1;
        for (const ch of row) {
          if (/\d/.test(ch)) file += +ch;
          else {
            const color = ch === ch.toUpperCase() ? 'w' : 'b';
            this._add(color + ch.toLowerCase(), `${file}${8 - i}`);
            file++;
          }
        }
      });
    }

    _add(code, sq) {
      const d = this.el.ownerDocument.createElement('div');
      d.className = `piece ${code} square-${sq}`;
      this.el.appendChild(d);
      return d;
    }

    pieceAt(sq) {
      return this.el.querySelector(`.piece.square-${sq}`);
    }

    /** Move like chess.com does: drop the captured element, re-class the mover. */
    move(from, to) {
      const mover = this.pieceAt(from);
      if (!mover) return;
      const victim = this.pieceAt(to);
      if (victim) victim.remove();
      mover.className = mover.className.replace(`square-${from}`, `square-${to}`);
      for (const h of this.el.querySelectorAll('.highlight')) h.remove();
      for (const sq of [from, to]) {
        const h = this.el.ownerDocument.createElement('div');
        h.className = `highlight square-${sq}`;
        this.el.insertBefore(h, this.el.firstChild.nextSibling);
      }
    }
  }

  SC.MockBoard = MockBoard;
  SC.START_FEN = START;
})(typeof window !== 'undefined' ? window : globalThis);
