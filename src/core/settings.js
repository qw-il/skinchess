/* SkinChess — shared settings + storage helpers. Loaded first by every context. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  SC.DEFAULTS = Object.freeze({
    enabled: true,
    pieceSet: 'studio',
    boardTheme: 'walnut',
    customLight: '#e8dcc4',
    customDark: '#7a5a3c',
    showCoordinates: true,
    highlightStyle: 'theme', // 'theme' | 'default'
    pieceAura: 'shadow', // 'none' | 'shadow' | 'glow' | 'pulse'
    moveEffect: 'ripple', // 'none' | 'ripple' | 'sparkle' | 'comet' | 'dust'
    captureEffect: 'explosion', // 'none' | 'explosion' | 'shatter' | 'lightning' | 'vortex'
    landingBounce: true,
    gameOverEffect: 'confetti', // 'none' | 'confetti' | 'fireworks'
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
