/* SkinChess — runtime: injects skin CSS, attaches watchers to boards, plays effects.
 * Shared by the chess.com content script and the popup's live preview. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  const BOARD_SELECTOR = 'wc-chess-board, chess-board, .skinchess-preview-board';
  const GAME_OVER_SELECTOR = '.game-over-modal-content, .game-over-modal-container, .game-over-header-component, [data-cy="game-over-modal"]';

  class Runtime {
    constructor(opts) {
      opts = opts || {};
      this.doc = opts.document || document;
      this.boardSelector = opts.boardSelector || BOARD_SELECTOR;
      this.settings = SC.normalizeSettings({});
      this.engine = new SC.EffectsEngine(this.doc);
      this.watchers = new Map();
      this.styleEl = null;
      this.gameOverShown = false;
      this.scanTimer = 0;
    }

    start(settings) {
      this.apply(settings);
      this.scan();
      this.scanTimer = setInterval(() => this.scan(), 1000);
    }

    apply(settings) {
      this.settings = SC.normalizeSettings(settings);
      if (!this.styleEl || !this.styleEl.isConnected) {
        this.styleEl = this.doc.createElement('style');
        this.styleEl.id = 'skinchess-style';
        (this.doc.head || this.doc.documentElement).appendChild(this.styleEl);
      }
      this.styleEl.textContent = SC.buildCSS(this.settings);
      this._filters();
      if (!this.settings.enabled) this.engine.clear();
    }

    // The piece-tint filters must be in the page's own DOM for `filter:url(#id)` to resolve.
    _filters() {
      const host = this.doc.body;
      if (!host) return;
      const markup = this.settings.enabled && this.settings.pieceTint ? SC.pieceFilterSVG(this.settings) : '';
      if (!this.filterEl || !this.filterEl.isConnected) {
        this.filterEl = this.doc.createElement('div');
        this.filterEl.id = 'skinchess-filters';
        this.filterEl.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
        host.appendChild(this.filterEl);
        this.filterMarkup = null;
      }
      if (this.filterMarkup !== markup) {
        this.filterEl.innerHTML = markup;
        this.filterMarkup = markup;
      }
    }

    scan() {
      this._filters();
      for (const [board, w] of this.watchers) {
        if (!board.isConnected) {
          w.disconnect();
          this.watchers.delete(board);
        }
      }
      for (const board of this.doc.querySelectorAll(this.boardSelector)) {
        if (!this.watchers.has(board)) this.watchers.set(board, new SC.BoardWatcher(board, (ev, b) => this.onMove(ev, b)));
      }
      // Game-over modal detection (best effort; chess.com markup changes over time).
      const over = !!this.doc.querySelector(GAME_OVER_SELECTOR);
      if (over && !this.gameOverShown) this.celebrate();
      this.gameOverShown = over;
    }

    _ok() {
      return this.settings.enabled && !this.doc.hidden;
    }

    mainBoard() {
      let best = null;
      let bestArea = 0;
      for (const board of this.watchers.keys()) {
        const r = board.getBoundingClientRect();
        if (r.width * r.height > bestArea) {
          best = board;
          bestArea = r.width * r.height;
        }
      }
      return best;
    }

    onMove(ev, board) {
      if (!this._ok()) return;
      const s = this.settings;
      const rect = board.getBoundingClientRect();
      if (rect.width < 40) return;
      const color = ev.color;
      const accent = SC.accentFor(color, s.boardTheme);
      const sig = SC.themeSignature(s.boardTheme);
      const pickFx = (set, v, key) => (v === 'theme' ? set[sig[key]] : v !== 'none' && set[v]);
      const captureFx = pickFx(SC.CAPTURE_FX, s.captureEffect, 'capture');
      const moveFx = pickFx(SC.MOVE_FX, s.moveEffect, 'move');
      const ctx = {
        board,
        to: SC.squareGeom(board, ev.to),
        from: ev.from ? SC.squareGeom(board, ev.from) : null,
        color,
        accent,
        intensity: s.intensity,
        palette: SC.themePalette(s.boardTheme),
      };
      if (ev.captured && captureFx) {
        const capColor = ev.captured[0];
        captureFx(this.engine, Object.assign({}, ctx, {
          to: SC.squareGeom(board, ev.capturedAt),
          capturedColor: capColor,
          capturedAccent: SC.accentFor(capColor, s.boardTheme),
        }));
      } else if (moveFx) {
        moveFx(this.engine, ctx);
      }
      if (s.landingBounce && ev.element && ev.element.animate) {
        try {
          ev.element.animate(
            [{ scale: '1' }, { scale: '1.16', offset: 0.35 }, { scale: '0.95', offset: 0.7 }, { scale: '1' }],
            { duration: 320, easing: 'ease-out' }
          );
        } catch (e) {
          /* older browsers without individual transform properties */
        }
      }
    }

    celebrate(board) {
      if (!this._ok()) return;
      const s = this.settings;
      board = board || this.mainBoard();
      const v = s.gameOverEffect === 'theme' ? SC.themeSignature(s.boardTheme).end : s.gameOverEffect;
      if (!board || v === 'none' || !SC.END_FX[v]) return;
      SC.END_FX[v](this.engine, { board, intensity: s.intensity, palette: SC.themePalette(s.boardTheme) });
    }
  }

  SC.Runtime = Runtime;
})(typeof window !== 'undefined' ? window : globalThis);
