import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.VELORA_URL || 'http://127.0.0.1:4173';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = new URL('../screenshots/web/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const POSITIONS = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const VIEWPORTS = [
  { width: 1440, height: 900, label: 'desktop' },
  { width: 390, height: 844, label: 'mobile' },
];

const report = { base: BASE, generatedAt: new Date().toISOString(), viewports: [] };

async function readState(page) {
  return page.evaluate(() => {
    const film = document.querySelector('.film-scroll');
    const canvas = document.querySelector('.frame-canvas');
    const copies = [...document.querySelectorAll('.film-slide')];
    let pixels = null;
    if (canvas && canvas.getContext('2d')) {
      const ctx = canvas.getContext('2d', { alpha: false });
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0;
      let dark = 0;
      let samples = 0;
      for (let i = 0; i < data.length; i += 4 * 97) {
        const luminance = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        sum += luminance;
        if (luminance < 12) dark += 1;
        samples += 1;
      }
      pixels = {
        meanLuminance: Number((sum / Math.max(1, samples)).toFixed(2)),
        darkFraction: Number((dark / Math.max(1, samples)).toFixed(4)),
      };
    }
    return {
      scene: film?.getAttribute('data-scene') ?? null,
      frameScene: film?.getAttribute('data-frame-scene') ?? null,
      copy: Number(film?.getAttribute('data-copy') ?? 0),
      frame: Number(film?.getAttribute('data-frame') ?? 0),
      progress: Number(film?.getAttribute('data-progress') ?? 0),
      still: film?.getAttribute('data-still') ?? null,
      copyOpacity: copies.map((node) => Number(Number(node.style.opacity).toFixed(3))),
      pixels,
    };
  });
}

async function run(viewport) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 300));
  });
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.film-scroll');
  await page.waitForTimeout(2200);

  const states = [];
  for (const percent of POSITIONS) {
    await page.evaluate((p) => {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const film = document.querySelector('.film-scroll');
      const top = film
        ? film.offsetTop + Math.max(0, film.offsetHeight - innerHeight) * (p / 100)
        : (max * p) / 100;
      window.scrollTo({ top: Math.min(max, Math.max(0, top)), behavior: 'auto' });
    }, percent);
    await page.waitForTimeout(1000);
    states.push({ percent, ...(await readState(page)) });
  }

  report.viewports.push({ ...viewport, errors, states });
  await browser.close();
}

await mkdir(OUT, { recursive: true });
for (const viewport of VIEWPORTS) await run(viewport);

const failures = [];
for (const entry of report.viewports) {
  if (entry.errors.length) failures.push(`${entry.label}: console errors`);
  let lastFrame = -1;
  let lastProgress = -1;
  for (const state of entry.states) {
    if (state.scene !== 'ONE' || state.frameScene !== 'ONE') {
      failures.push(`${entry.label} ${state.percent}%: scene changed`);
    }
    if (state.frame < lastFrame) failures.push(`${entry.label} ${state.percent}%: frame went backwards`);
    if (state.progress + 0.001 < lastProgress) {
      failures.push(`${entry.label} ${state.percent}%: progress went backwards`);
    }
    if (state.still === 'false' && state.pixels && state.pixels.darkFraction > 0.85) {
      failures.push(`${entry.label} ${state.percent}%: near-black frame`);
    }
    lastFrame = state.frame;
    lastProgress = state.progress;
  }
}

report.failures = failures;
report.pass = failures.length === 0;
const path = join(OUT, 'one_take_audit.json');
await writeFile(path, JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify({
  pass: report.pass,
  failures,
  scenes: [...new Set(report.viewports.flatMap((v) => v.states.map((s) => s.scene)))],
  frames: report.viewports.map((v) => `${v.label}:${v.states[0].frame}->${v.states.at(-1).frame}`),
  report: path,
}, null, 2));
if (!report.pass) process.exitCode = 1;
