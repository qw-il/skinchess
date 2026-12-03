/* Renders icons/icon{16,32,48,128}.png: a 4x4 crop of the Faceted Slate board in its gold frame.
 * Usage: node scripts/build-icons.js   (uses the pre-installed Playwright Chromium) */
const path = require('path');
const fs = require('fs');
require('../src/core/settings.js');
require('../src/core/boards.js');
const SC = globalThis.SkinChess;
const { chromium } = require('playwright');

const board = SC.boardSVG('slate').replace('<svg ', '<svg x="14" y="14" width="200" height="200" ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs><clipPath id="c"><rect x="14" y="14" width="100" height="100" rx="4"/></clipPath></defs>
<rect width="128" height="128" rx="26" fill="#8d8468"/>
<rect x="5" y="5" width="118" height="118" rx="22" fill="none" stroke="#d9cc9f" stroke-width="3"/>
<g clip-path="url(#c)">${board}</g>
<rect x="14" y="14" width="100" height="100" rx="4" fill="none" stroke="#e2c47a" stroke-width="2.5"/></svg>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const out = path.join(__dirname, '..', 'icons');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'icon.svg'), svg);
  for (const size of [16, 32, 48, 128]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${size}" height="${size}">`);
    await page.screenshot({ path: path.join(out, `icon${size}.png`), omitBackground: true });
  }
  await browser.close();
  console.log('icons written to', out);
})();
