/* SkinChess — shared settings + storage helpers. Loaded first by every context. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  SC.DEFAULTS = Object.freeze({
    enabled: true,
    boardTheme: 'slate',
    boardFrame: true,
    showCoordinates: true,
    pieceTint: true, // recolour chess.com's pieces to match the board theme
    highlightStyle: 'theme', // 'theme' (gold) | 'default'
    // Effects: 'theme' plays the board theme's signature effect (see SC.themeSignature); others are fixed picks.
    moveEffect: 'theme', // 'none' | 'theme' | 'ripple' | 'sparkle' | 'comet' | 'dust' | 'facet' | 'stardust' | 'goldleaf' | 'petal' | 'rays'
    captureEffect: 'theme', // 'none' | 'theme' | 'explosion' | 'shatter' | 'lightning' | 'vortex' | 'stoneshatter' | 'gemburst' | 'supernova' | 'kintsugi' | 'splinter' | 'petals' | 'sunburst'
    landingBounce: true,
    gameOverEffect: 'theme', // 'none' | 'theme' | 'confetti' | 'fireworks' | 'gemrain' | 'shootingstars' | 'goldrain' | 'petalshower' | 'champagne'
    intensity: 1, // 0.25 .. 2
  });

  const KEY = 'skinchessSettings';

  function api() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) return chrome.storage.sync;
    return null;
  }

  SC.normalizeSettings = function (s) {
    const out = Object.assign({}, SC.DEFAULTS, s || {});
    out.intensity = Math.min(2, Math.max(0.25, Number(out.intensity) || 1));
    return out;
  };

  SC.loadSettings = function () {
    return new Promise((resolve) => {
      const store = api();
      if (!store) {
        try {
          resolve(SC.normalizeSettings(JSON.parse(localStorage.getItem(KEY) || '{}')));
        } catch (e) {
          resolve(SC.normalizeSettings({}));
        }
        return;
      }
      store.get(KEY, (res) => resolve(SC.normalizeSettings(res && res[KEY])));
    });
  };

  SC.saveSettings = function (settings) {
    const clean = SC.normalizeSettings(settings);
    return new Promise((resolve) => {
      const store = api();
      if (!store) {
        localStorage.setItem(KEY, JSON.stringify(clean));
        resolve(clean);
        return;
      }
      store.set({ [KEY]: clean }, () => resolve(clean));
    });
  };

  SC.onSettingsChanged = function (cb) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'sync' && changes[KEY]) cb(SC.normalizeSettings(changes[KEY].newValue));
      });
    }
  };

  SC.svgDataUri = function (svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
})(typeof window !== 'undefined' ? window : globalThis);
