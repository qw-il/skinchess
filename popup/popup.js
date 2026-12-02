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
  function pieceImg(set, code) {
    const img = document.createElement('img');
    img.src = SC.svgDataUri(SC.pieceSVG(set, code[0], code[1]));
    img.alt = '';
    return img;
  }

  function buildPieceGrid() {
    const grid = $('pieceGrid');
    grid.textContent = '';
    for (const [id, set] of Object.entries(SC.PIECE_SETS)) {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.value = id;
      card.title = set.name;
      const row = document.createElement('div');
      row.className = 'piece-row';
      ['wk', 'wn', 'wp', 'bq', 'bb', 'bp'].forEach((c) => row.appendChild(pieceImg(id, c)));
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = set.name;
      card.append(row, name);
      card.addEventListener('click', () => save({ pieceSet: id }));
      grid.appendChild(card);
    }
  }

  function buildBoardGrid() {
    const grid = $('boardGrid');
    grid.textContent = '';
    for (const [id, theme] of Object.entries(SC.BOARD_THEMES)) {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.value = id;
      card.title = theme.name;
      const img = document.createElement('img');
      img.className = 'board-thumb';
      img.alt = '';
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = theme.name;
      card.append(img, name);
      card.addEventListener('click', () => save({ boardTheme: id }));
      grid.appendChild(card);
    }
  }

  function render() {
    $('enabled').checked = settings.enabled;
    document.body.classList.toggle('off', !settings.enabled);
    for (const c of $('pieceGrid').children) c.classList.toggle('selected', c.dataset.value === settings.pieceSet);
    for (const c of $('boardGrid').children) {
      c.classList.toggle('selected', c.dataset.value === settings.boardTheme);
      const img = c.querySelector('img');
      const src = SC.svgDataUri(SC.boardSVG(c.dataset.value, settings));
      if (img.getAttribute('src') !== src) img.src = src;
    }
    $('customColors').classList.toggle('disabled', settings.boardTheme !== 'custom');
    for (const id of ['pieceAura', 'highlightStyle', 'moveEffect', 'captureEffect', 'gameOverEffect', 'customLight', 'customDark', 'intensity']) {
      if (document.activeElement !== $(id)) $(id).value = settings[id];
    }
    $('showCoordinates').checked = settings.showCoordinates;
    $('landingBounce').checked = settings.landingBounce;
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
    for (const id of ['pieceAura', 'highlightStyle', 'moveEffect', 'captureEffect', 'gameOverEffect']) {
      $(id).addEventListener('change', (e) => {
        save({ [id]: e.target.value });
        if (e.target.dataset.preview) preview(e.target.dataset.preview);
      });
    }
    for (const id of ['showCoordinates', 'landingBounce']) {
      $(id).addEventListener('change', (e) => {
        save({ [id]: e.target.checked });
        if (e.target.dataset.preview) preview(e.target.dataset.preview);
      });
    }
    for (const id of ['customLight', 'customDark']) {
      $(id).addEventListener('input', (e) => save({ [id]: e.target.value, boardTheme: 'custom' }));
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

  buildPieceGrid();
  buildBoardGrid();
  wire();
  SC.loadSettings().then((s) => {
    settings = s;
    runtime.start(previewSettings());
    render();
  });
})();
