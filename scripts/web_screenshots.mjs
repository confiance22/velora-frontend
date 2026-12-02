import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.VELORA_URL || 'http://127.0.0.1:4173';
const OUT = new URL('../screenshots/web/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const POSITIONS = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

const report = { base: BASE, viewports: [], consoleErrors: [], failedRequests: [] };

async function capture(page, name, viewport) {
  const path = join(OUT, `${viewport.width}x${viewport.height}`, `${name}.jpg`);
  await mkdir(join(OUT, `${viewport.width}x${viewport.height}`), { recursive: true });
  await page.screenshot({ path, type: 'jpeg', quality: 82 });
  return path;
}

async function scrollToPercent(page, percent) {
  await page.evaluate((p) => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const film = document.querySelector('.film-scroll');
    const top = film
      ? film.offsetTop + Math.max(0, film.offsetHeight - innerHeight) * (p / 100)
      : (max * p) / 100;
    window.scrollTo({ top: Math.min(max, Math.max(0, top)), behavior: 'auto' });
  }, percent);
  await page.waitForTimeout(700);
  return page.evaluate(() => {
    const film = document.querySelector('.film-scroll');
    if (!film) return null;
    return {
      scene: film.getAttribute('data-scene') ?? film.getAttribute('data-frame-scene'),
      copy: film.getAttribute('data-copy'),
      frame: film.getAttribute('data-frame'),
      progress: film.getAttribute('data-progress'),
      still: film.getAttribute('data-still'),
    };
  });
}

async function run(viewport) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 400));
  });
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 400)));
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText ?? 'unknown';
    if (reason === 'net::ERR_ABORTED') return;
    report.failedRequests.push(`${viewport.width}: ${request.url()} :: ${reason}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      report.failedRequests.push(`${viewport.width}: ${response.status()} ${response.url()}`);
    }
  });

  const entry = { viewport, routes: {} };
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.film-scroll', { timeout: 20000 });
  const frames = [];
  for (const percent of POSITIONS) {
    const state = await scrollToPercent(page, percent);
    frames.push({ percent, state, file: await capture(page, `home_${String(percent).padStart(3, '0')}`, viewport) });
  }
  entry.routes.home = frames;

  for (const [name, url] of [
    ['fleet', '/bikes'],
    ['details', '/bikes/1'],
    ['login', '/login'],
    ['register', '/register'],
    ['booking', '/book/1'],
    ['admin', '/admin'],
    ['about', '/about'],
    ['contact', '/contact'],
  ]) {
    await page.goto(`${BASE}${url}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);
    entry.routes[name] = {
      url: page.url(),
      file: await capture(page, name, viewport),
      title: await page.title(),
    };
  }

  entry.consoleErrors = errors;
  report.viewports.push(entry);
  await browser.close();
}

await mkdir(OUT, { recursive: true });
await run({ width: 1440, height: 900 });
await run({ width: 390, height: 844 });
report.consoleErrors = report.viewports.flatMap((v) => v.consoleErrors ?? []);
await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify({ screenshots: report.viewports.reduce((n, v) => n + Object.keys(v.routes).length, 0), errors: report.consoleErrors.length, failed: report.failedRequests.length, report: join(OUT, 'report.json') }, null, 2));
