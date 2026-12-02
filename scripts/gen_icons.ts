// One-time: rasterise public/icons/icon.svg into the PNG sizes the web app
// manifest and iOS need. The PNGs are committed; rerun only if the SVG changes.
//   npx tsx scripts/gen_icons.ts
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { SPLASH, splashFile } from '../src/data/splash.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const svg = fs.readFileSync(path.join(ROOT, 'public/icons/icon.svg'), 'utf8');
const exe =
  process.env.PW_CHROMIUM_PATH ??
  ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find((p) => fs.existsSync(p)) ??
  '';

const targets: { file: string; size: number; padding: number }[] = [
  { file: 'icon-192.png', size: 192, padding: 0 },
  { file: 'icon-512.png', size: 512, padding: 0 },
  { file: 'maskable-512.png', size: 512, padding: 0.12 }, // safe zone for adaptive icons
  { file: 'apple-touch-icon.png', size: 180, padding: 0 },
];

const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
for (const t of targets) {
  const page = await browser.newPage({ viewport: { width: t.size, height: t.size } });
  const inner = Math.round(t.size * (1 - 2 * t.padding));
  await page.setContent(
    `<html><body style="margin:0;background:#0B2026;display:grid;place-items:center;width:${t.size}px;height:${t.size}px">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`
  );
  await page.screenshot({ path: path.join(ROOT, 'public/icons', t.file), omitBackground: false });
  await page.close();
  console.log('wrote', t.file);
}

// iOS launch screens (apple-touch-startup-image): one per iPhone portrait
// resolution. Navy ground, the mark centred, the name underneath.
for (const s of SPLASH) {
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr });
  await page.setContent(
    `<html><body style="margin:0;background:#F6F7F9;display:grid;place-items:center;width:${s.w}px;height:${s.h}px;font-family:-apple-system,system-ui,sans-serif">` +
      `<div style="display:grid;justify-items:center;gap:18px"><div style="width:96px;height:96px;border-radius:22px;overflow:hidden">${svg.replace('<svg ', '<svg width="96" height="96" ')}</div>` +
      `<div style="color:#15181E;font-weight:700;font-size:20px;letter-spacing:-.01em">CCDV-F Field Lab</div>` +
      `<div style="color:#5F6774;font-size:13px">Claude Certified Developer</div></div></body></html>`
  );
  const file = splashFile(s);
  await page.screenshot({ path: path.join(ROOT, 'public/icons', file) });
  await page.close();
  console.log('wrote', file);
}
await browser.close();
