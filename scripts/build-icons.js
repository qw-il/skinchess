/* Renders icons/icon{16,32,48,128}.png from the extension's own knight SVG.
 * Usage: node scripts/build-icons.js   (uses the pre-installed Playwright Chromium) */
const path = require('path');
const fs = require('fs');
require('../src/core/settings.js');
require('../src/core/pieces.js');
const SC = globalThis.SkinChess;
const { chromium } = require('playwright');

const knight = SC.pieceSVG('neon', 'w', 'n').replace('<svg ', '<svg x="10" y="8" width="108" height="108" ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#1a1040"/></linearGradient></defs>
<rect width="128" height="128" rx="28" fill="url(#bg)"/>
<path d="M0 64h64v64H28a28 28 0 0 1-28-28z M64 0h36a28 28 0 0 1 28 28v36H64z" fill="#ffffff" opacity="0.08"/>
${knight}</svg>`;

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
