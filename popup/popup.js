/* SkinChess — popup UI: skin pickers, effect settings and a live preview board. */
(function () {
  'use strict';
  const SC = window.SkinChess;
  const $ = (id) => document.getElementById(id);

  let settings = SC.normalizeSettings({});
  const runtime = new SC.Runtime({ boardSelector: '.skinchess-preview-board' });
  const board = new SC.MockBoard($('previewBoard'));
  let demoTimers = [];

  // A short attacking line with several captures, ending in a king capture recapture.
  const DEMO = [
    ['52', '54'], ['57', '55'], ['71', '63'], ['28', '36'], ['61', '34'], ['77', '66'],
    ['63', '75'], ['47', '45'], ['54', '45'], ['66', '45'], ['75', '67'], ['58', '67'],
  ];

  // The preview always shows the skin; the master switch only affects chess.com tabs.
  const previewSettings = () => Object.assign({}, settings, { enabled: true });

  function save(patch) {
    settings = SC.normalizeSettings(Object.assign({}, settings, patch));
    runtime.apply(previewSettings());
    render();
    SC.saveSettings(settings);
  }

  function stopDemo() {
    demoTimers.forEach(clearTimeout);
    demoTimers = [];
    $('demoBtn').disabled = false;
  }

  function resetBoard(fen) {
    stopDemo();
    runtime.engine.clear();
    board.setPosition(fen || SC.START_FEN);
  }

  function later(fn, ms) {
    demoTimers.push(setTimeout(fn, ms));
  }

  function playDemo() {
    resetBoard();
    $('demoBtn').disabled = true;
    DEMO.forEach(([f, t], i) => later(() => board.move(f, t), 400 + i * 650));
    later(() => {
      runtime.celebrate(board.el);
      $('demoBtn').disabled = false;
    }, 400 + DEMO.length * 650 + 200);
  }

  function preview(kind) {
    if (kind === 'move') {
      resetBoard();
      later(() => board.move('71', '63'), 120);
    } else if (kind === 'capture') {
      resetBoard('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR');
      later(() => board.move('54', '45'), 120);
    } else if (kind === 'end') {
      runtime.engine.clear();
      runtime.celebrate(board.el);
    }
  }

  // ---- Builders ---------------------------------------------------------------
  function themeCard(id, t, framed) {
    const card = document.createElement('div');
    card.className = 'theme';
    card.dataset.value = id;
    card.title = t.name;
    const img = document.createElement('img');
    img.alt = '';
    if (framed) {
      img.src = SC.svgDataUri(SC.framedBoardSVG(id));
    } else {
      img.src = SC.svgDataUri(SC.boardSVG(id));
      img.style.boxShadow = `0 0 0 2px ${t.frame}, 0 0 0 5px ${t.frameDark}, 0 0 0 6px ${t.frame}`;
    }
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = t.name;
    card.append(img, name);
    card.addEventListener('click', () => {
      save({ boardTheme: id });
      // Show off the theme's own effects when they follow the theme.
      if (settings.captureEffect === 'theme') preview('capture');
    });
    return card;
  }

  function buildThemeGrid() {
    for (const [id, t] of Object.entries(SC.COLLECTION_THEMES)) $('collectionGrid').appendChild(themeCard(id, t, true));
    for (const [id, t] of Object.entries(SC.BOARD_THEMES)) $('themeGrid').appendChild(themeCard(id, t, false));
  }

  function render() {
    $('enabled').checked = settings.enabled;
    for (const c of document.querySelectorAll('.theme')) c.classList.toggle('selected', c.dataset.value === settings.boardTheme);
    document.body.classList.toggle('off', !settings.enabled);
    for (const id of ['highlightStyle', 'moveEffect', 'captureEffect', 'gameOverEffect', 'intensity']) {
      if (document.activeElement !== $(id)) $(id).value = settings[id];
    }
    for (const id of ['showCoordinates', 'landingBounce', 'boardFrame', 'pieceTint']) $(id).checked = settings[id];
    $('intensityOut').textContent = `${Math.round(settings.intensity * 100)}%`;
  }

  // ---- Wiring -----------------------------------------------------------------
  function wire() {
    document.querySelectorAll('.tab').forEach((tab) =>
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + tab.dataset.tab));
      })
    );
    $('enabled').addEventListener('change', (e) => save({ enabled: e.target.checked }));
    for (const id of ['highlightStyle', 'moveEffect', 'captureEffect', 'gameOverEffect']) {
      $(id).addEventListener('change', (e) => {
        save({ [id]: e.target.value });
        if (e.target.dataset.preview) preview(e.target.dataset.preview);
      });
    }
    for (const id of ['showCoordinates', 'landingBounce', 'boardFrame', 'pieceTint']) {
      $(id).addEventListener('change', (e) => {
        save({ [id]: e.target.checked });
        if (e.target.dataset.preview) preview(e.target.dataset.preview);
      });
    }
    $('intensity').addEventListener('input', (e) => save({ intensity: parseFloat(e.target.value) }));
    $('intensity').addEventListener('change', () => preview('capture'));
    $('demoBtn').addEventListener('click', playDemo);
    $('celebrateBtn').addEventListener('click', () => preview('end'));
    $('resetBtn').addEventListener('click', () => resetBoard());
    $('resetAll').addEventListener('click', () => {
      settings = SC.normalizeSettings({});
      save({});
    });
  }

  buildThemeGrid();
  wire();
  SC.loadSettings().then((s) => {
    settings = s;
    runtime.start(previewSettings());
    render();
  });
})();
