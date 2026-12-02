/* SkinChess — watches a chess.com board's piece elements and reports moves.
 * chess.com pieces look like: <div class="piece wp square-52"> (file 5, rank 2). */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  const CODE_RE = /(?:^|\s)([wb][pnbrqk])(?:\s|$)/;
  const SQ_RE = /(?:^|\s)square-(\d)(\d)(?:\s|$)/;

  function snapshot(board) {
    const map = new Map();
    const els = new Map();
    for (const el of board.querySelectorAll('.piece')) {
      if (el.classList.contains('ghost')) continue;
      const cls = el.className && el.className.baseVal != null ? el.className.baseVal : el.className;
      const code = CODE_RE.exec(cls);
      const sq = SQ_RE.exec(cls);
      if (!code || !sq) continue;
      const key = sq[1] + sq[2];
      map.set(key, code[1]);
      els.set(key, el);
    }
    return { map, els };
  }

  /** Diff two snapshots into a single move event (or null). */
  function diff(prev, next) {
    const to = [];
    const from = [];
    for (const [sq, code] of next) if (prev.get(sq) !== code) to.push(sq);
    for (const [sq, code] of prev) if (next.get(sq) !== code) from.push(sq);
    if (!to.length || to.length > 2 || from.length > 3) return null; // nothing, or a whole new position

    const countDelta = next.size - prev.size;
    // Prefer the king when castling (two pieces land at once).
    let dest = to[0];
    if (to.length === 2) {
      const k = to.find((s) => next.get(s)[1] === 'k');
      if (k) dest = k;
      else if (countDelta > 0) {
        // Taking a move back: the piece that returned to a now-empty-before square.
        dest = to.find((s) => !prev.has(s)) || to[0];
      }
    }
    const piece = next.get(dest);
    const color = piece[0];
    let origin =
      from.find((s) => s !== dest && prev.get(s) === piece && !next.has(s)) ||
      from.find((s) => s !== dest && prev.get(s) === piece) ||
      from.find((s) => s !== dest && prev.get(s) === color + 'p'); // promotion
    let captured = null;
    let capturedAt = null;
    if (countDelta < 0) {
      const p = prev.get(dest);
      if (p && p[0] !== color) {
        captured = p;
        capturedAt = dest;
      } else {
        const ep = from.find((s) => s !== dest && s !== origin && prev.get(s) && prev.get(s)[0] !== color);
        if (ep) {
          captured = prev.get(ep);
          capturedAt = ep;
        }
      }
    }
    return {
      piece,
      color,
      from: origin || null,
      to: dest,
      captured,
      capturedAt,
      castle: to.length === 2 && piece[1] === 'k' && countDelta === 0,
      undo: countDelta > 0,
    };
  }

  class BoardWatcher {
    constructor(board, onMove) {
      this.board = board;
      this.onMove = onMove;
      this.prev = snapshot(board);
      this.timer = 0;
      this.observer = new MutationObserver(() => this._schedule());
      this.observer.observe(board, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    }
    _schedule() {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this._check(), 30);
    }
    _check() {
      const next = snapshot(this.board);
      const ev = diff(this.prev.map, next.map);
      this.prev = next;
      if (ev) {
        ev.element = next.els.get(ev.to) || null;
        this.onMove(ev, this.board);
      }
    }
    disconnect() {
      this.observer.disconnect();
      clearTimeout(this.timer);
    }
  }

  /** Square key "52" → centre position in square units on screen orientation. */
  SC.squareGeom = function (board, key) {
    const file = +key[0];
    const rank = +key[1];
    const flipped = board.classList.contains('flipped');
    const col = flipped ? 8 - file : file - 1;
    const row = flipped ? rank - 1 : 8 - rank;
    return { col, row, x: col + 0.5, y: row + 0.5 };
  };

  SC.BoardWatcher = BoardWatcher;
  SC.diffPositions = diff;
})(typeof window !== 'undefined' ? window : globalThis);
