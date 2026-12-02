import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.VELORA_URL || 'http://127.0.0.1:4173';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = new URL('../screenshots/web/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const POSITIONS = [0, 8, 17, 30, 45, 55, 65, 75, 88, 96, 100];
const VIEWPORTS = [
  { width: 1440, height: 900, label: 'desktop' },
  { width: 390, height: 844, label: 'mobile' },
];

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const report = { base: BASE, viewports: [] };

for (const viewport of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 240));
  });
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 240)));
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.film-scroll');
  await page.waitForTimeout(2600);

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
    await page.waitForTimeout(900);
    states.push(await page.evaluate((p) => {
      const rect = (selector) => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return {
          top: Number(box.top.toFixed(1)),
          bottom: Number(box.bottom.toFixed(1)),
          left: Number(box.left.toFixed(1)),
          right: Number(box.right.toFixed(1)),
          width: Number(box.width.toFixed(1)),
          height: Number(box.height.toFixed(1)),
        };
      };
      const film = document.querySelector('.film-scroll');
      const copies = [...document.querySelectorAll('.film-slide')].map((node, index) => {
        const opacity = Number(node.style.opacity || 0);
        const box = node.getBoundingClientRect();
        return {
          index: index + 1,
          opacity,
          top: Number(box.top.toFixed(1)),
          height: Number(box.height.toFixed(1)),
          scrollHeight: node.scrollHeight,
          title: node.querySelector('.chapter-title')?.textContent ?? '',
        };
      });
      const visible = copies.filter((copy) => copy.opacity > 0.5);
      const overlap = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
      const nav = rect('.nav-dock');
      const hud = rect('.film-hud');
      const caption = rect('.film-caption');
      const progress = rect('.film-progress');
      const visibleNode = [...document.querySelectorAll('.film-slide')].find((node) => Number(node.style.opacity) > 0.5);
      const copyBox = visibleNode ? (() => {
        const box = visibleNode.getBoundingClientRect();
        return { top: Number(box.top.toFixed(1)), bottom: Number(box.bottom.toFixed(1)) };
      })() : null;
      return {
        percent: p,
        frame: Number(film?.getAttribute('data-frame') ?? 0),
        copy: Number(film?.getAttribute('data-copy') ?? 0),
        visibleCopies: visible.map((copy) => copy.index),
        copies,
        nav,
        hud,
        caption,
        progress,
        copyBox,
        overlaps: {
          captionProgress: overlap(caption, progress),
          captionNav: overlap(caption, nav),
          hudNav: overlap(hud, nav),
          copyHud: overlap(copyBox, hud),
          copyProgress: overlap(copyBox, progress),
        },
        horizontalOverflow: document.documentElement.scrollWidth - innerWidth,
        stageHeight: innerHeight,
        hudFontSize: getComputedStyle(document.querySelector('.film-hud') || document.body).fontSize,
        titleFontSize: visibleNode ? getComputedStyle(visibleNode.querySelector('.chapter-title') || document.body).fontSize : null,
      };
    }, percent));
  }

  report.viewports.push({ ...viewport, errors, states });
  await page.close();
}

await browser.close();
await mkdir(OUT, { recursive: true });
const path = join(OUT, 'film_layout.json');
await writeFile(path, JSON.stringify(report, null, 2), 'utf8');

for (const viewport of report.viewports) {
  console.log(`\n${viewport.label} ${viewport.width}x${viewport.height} errors=${viewport.errors.length}`);
  for (const state of viewport.states) {
    const issues = Object.entries(state.overlaps).filter(([, value]) => value).map(([key]) => key);
    console.log(
      `${String(state.percent).padStart(3)}% frame ${String(state.frame).padStart(3)} copy ${state.copy} visible=${state.visibleCopies.join(',') || '-'} copyTop=${state.copyBox?.top ?? '-'} copyBottom=${state.copyBox?.bottom ?? '-'} overflow=${state.horizontalOverflow} issues=${issues.join('|') || 'none'}`,
    );
  }
}
console.log(`\nreport: ${path}`);
