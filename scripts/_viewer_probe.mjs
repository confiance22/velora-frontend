import { chromium } from 'playwright-core';

const BASE = process.env.VELORA_URL || 'http://127.0.0.1:4173';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PATH = process.env.VELORA_PATH || '/bikes/1';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
const requests = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text().slice(0, 400));
});
page.on('pageerror', (error) => errors.push(`pageerror: ${String(error).slice(0, 400)}`));
page.on('requestfailed', (request) => requests.push(`${request.url()} :: ${request.failure()?.errorText}`));

await page.goto(`${BASE}${PATH}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(9000);

const result = await page.evaluate(() => {
  const viewer = document.querySelector('.viewer-canvas');
  const poster = document.querySelector('.viewer-poster');
  let pixels = null;
  if (viewer && viewer.tagName === 'CANVAS') {
    try {
      const context = viewer.getContext('webgl2') || viewer.getContext('webgl');
      if (context) {
        const width = viewer.width;
        const height = viewer.height;
        const data = new Uint8Array(width * height * 4);
        context.readPixels(0, 0, width, height, context.RGBA, context.UNSIGNED_BYTE, data);
        let lit = 0;
        let opaque = 0;
        let samples = 0;
        for (let index = 0; index < data.length; index += 4 * 211) {
          const alpha = data[index + 3];
          if (alpha > 8) opaque += 1;
          if (data[index] + data[index + 1] + data[index + 2] > 90) lit += 1;
          samples += 1;
        }
        pixels = { width, height, opaqueFraction: Number((opaque / samples).toFixed(4)), litFraction: Number((lit / samples).toFixed(4)) };
      }
    } catch (error) {
      pixels = { error: String(error).slice(0, 200) };
    }
  }
  return {
    hasCanvas: Boolean(viewer),
    canvasBox: viewer ? { width: viewer.clientWidth, height: viewer.clientHeight } : null,
    posterShown: Boolean(poster),
    posterSrc: poster?.getAttribute('src') ?? null,
    pixels,
    bodyText: document.body.innerText.slice(0, 400),
  };
});

console.log(JSON.stringify({ errors, failedRequests: requests.slice(0, 10), result }, null, 2));
await browser.close();
