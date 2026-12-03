/* End-to-end check: loads the unpacked extension in Chromium, serves dev/chesscom-mock.html
 * at a chess.com URL so the real content script injects, plays moves, and saves screenshots.
 * Usage: node dev/e2e.js [outDir] */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'shots'));
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const userData = fs.mkdtempSync(path.join(require('os').tmpdir(), 'skinchess-'));
  const ctx = await chromium.launchPersistentContext(userData, {
    headless: true,
    channel: 'chromium', // the new headless mode, which supports extensions
    args: [`--disable-extensions-except=${ROOT}`, `--load-extension=${ROOT}`],
    viewport: { width: 900, height: 620 },
  });
  const errors = [];
  await ctx.route('https://www.chess.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(__dirname, 'chesscom-mock.html'), 'utf8') })
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('page: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
  await page.goto('https://www.chess.com/game/test');
  await sleep(1500);

  const bg = await page.evaluate(() => getComputedStyle(document.querySelector('wc-chess-board')).backgroundImage.slice(0, 40));
  const piece = await page.evaluate(() => getComputedStyle(document.querySelector('.piece.wn')).backgroundImage.slice(0, 40));
  console.log('board bg:', bg);
  console.log('piece bg:', piece);
  await page.screenshot({ path: path.join(OUT, '1-skinned.png') });

  await page.evaluate(() => move('52', '54'));
  await sleep(180);
  await page.screenshot({ path: path.join(OUT, '2-move-effect.png') });
  await sleep(800);
  await page.evaluate(() => move('57', '55'));
  await sleep(700);
  await page.evaluate(() => setFen('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR'));
  await sleep(500);
  await page.evaluate(() => move('54', '45'));
  await sleep(160);
  await page.screenshot({ path: path.join(OUT, '3-capture-effect.png') });
  await sleep(1200);
  await page.evaluate(() => gameOver());
  await sleep(1900);
  await page.screenshot({ path: path.join(OUT, '4-game-over.png') });

  // Unpacked extension ids are derived from the sha256 of the absolute path.
  const extId = [...require('crypto').createHash('sha256').update(ROOT).digest('hex').slice(0, 32)]
    .map((c) => String.fromCharCode(97 + parseInt(c, 16)))
    .join('');
  const popup = await ctx.newPage();
  popup.on('pageerror', (e) => errors.push('popup: ' + e.message));
  await popup.setViewportSize({ width: 360, height: 820 });
  await popup.goto(`chrome-extension://${extId}/popup/popup.html`);
  await sleep(600);
  await popup.screenshot({ path: path.join(OUT, '5-popup-pieces.png'), fullPage: true });
  // Change settings in the popup and confirm the chess.com tab updates live.
  await popup.click('.tab[data-tab="effects"]');
  await popup.selectOption('#captureEffect', 'lightning');
  await sleep(150);
  await popup.screenshot({ path: path.join(OUT, '6-popup-effects.png'), fullPage: true });
  await popup.click('.tab[data-tab="style"]');
  await popup.screenshot({ path: path.join(OUT, '7-popup-style.png'), fullPage: true });
  await sleep(500);
  await page.bringToFront();
  await page.evaluate(() => setFen('rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR'));
  await sleep(500);
  await page.evaluate(() => move('54', '45'));
  await sleep(150);
  await page.screenshot({ path: path.join(OUT, '8-live-lightning.png') });

  // Exercise every effect + piece set + board in the popup preview and watch for errors.
  await popup.click('.tab[data-tab="effects"]');
  for (const v of ['ripple', 'sparkle', 'comet', 'dust', 'facet', 'stardust', 'goldleaf', 'petal', 'rays', 'theme']) { await popup.selectOption('#moveEffect', v); await sleep(250); }
  for (const v of ['explosion', 'shatter', 'lightning', 'vortex', 'stoneshatter', 'gemburst', 'supernova', 'kintsugi', 'splinter', 'petals', 'sunburst', 'theme']) {
    await popup.selectOption('#captureEffect', v);
    await sleep(300);
    await popup.screenshot({ path: path.join(OUT, `fx-capture-${v}.png`), clip: { x: 0, y: 50, width: 360, height: 300 } });
  }
  for (const v of ['confetti', 'fireworks', 'gemrain', 'shootingstars', 'goldrain', 'petalshower', 'champagne', 'theme']) {
    await popup.selectOption('#gameOverEffect', v);
    await sleep(900);
    await popup.screenshot({ path: path.join(OUT, `fx-end-${v}.png`), clip: { x: 0, y: 50, width: 360, height: 300 } });
  }
  await popup.click('.tab[data-tab="style"]');
  await popup.click('#boardFrame');
  await popup.click('#boardFrame');
  for (const id of ['malachite', 'lapis', 'lacquer', 'burl', 'blush', 'deco', 'onyx', 'jade', 'midnight', 'lagoon', 'sandstone', 'amethyst', 'obsidian', 'ivory', 'slate']) await popup.click(`.theme[data-value="${id}"]`);
  await popup.click('.theme[data-value="malachite"]');
  await popup.screenshot({ path: path.join(OUT, '10-popup-collection.png'), fullPage: true });
  await page.bringToFront();
  await sleep(400);
  await page.screenshot({ path: path.join(OUT, '11-live-malachite.png') });
  await popup.bringToFront();
  await popup.click('#demoBtn');
  await sleep(4000);
  await popup.screenshot({ path: path.join(OUT, '9-popup-demo.png') });

  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
  await ctx.close();
})();
