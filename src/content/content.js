/* SkinChess — chess.com content script entry point. */
(function () {
  'use strict';
  const SC = window.SkinChess;
  if (!SC || window.__skinchessStarted) return;
  window.__skinchessStarted = true;

  const runtime = new SC.Runtime();
  SC.runtime = runtime;

  SC.loadSettings().then((settings) => {
    const begin = () => runtime.start(settings);
    // Style is injected immediately (document_start) to avoid a flash of the default skin;
    // board watching starts once the DOM exists.
    runtime.apply(settings);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin, { once: true });
    else begin();
  });

  SC.onSettingsChanged((settings) => runtime.apply(settings));

  // Allow the popup's "Test on this page" button to trigger effects.
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === 'skinchess:celebrate') runtime.celebrate();
    });
  }
})();
