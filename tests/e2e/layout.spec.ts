import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Readability guard at phone width (iPhone 14/15/16: 390px), on every route:
//   - the page never scrolls sideways
//   - no text is clipped (cut off by overflow or an ellipsis)
//   - no block of text is squeezed into a narrow column ("long and skinny")
// Code blocks and genuinely wide content scroll inside their own container,
// so they are exempt.
const dist = path.resolve(import.meta.dirname, '../../dist');
function routes(dir = dist, prefix = ''): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (['_astro', 'pagefind', 'fonts', 'icons', 'data', 'labs-nb'].includes(e.name)) continue;
      out.push(...routes(path.join(dir, e.name), `${prefix}${e.name}/`));
    } else if (e.name === 'index.html') out.push(prefix);
  }
  return out;
}
const REDIRECTS = new Set(['quiz/', 'mock/', 'logistics/']);
const all = routes().filter((r) => !REDIRECTS.has(r));

type Problem = { kind: string; text: string; width?: number };

for (const theme of ['light', 'dark'] as const) {
  test(`phone layout is readable on all ${all.length} routes (${theme})`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: theme });
    const page = await ctx.newPage();
    // Keep the one-time install hint out of the way.
    await page.addInitScript(() => localStorage.setItem('ccdvf:v2:installHint', 'dismissed'));
    const failures: string[] = [];
    for (const r of all) {
      await page.goto(r);
      await page.waitForTimeout(150);
      const problems: Problem[] = await page.evaluate(() => {
        const out: { kind: string; text: string; width?: number }[] = [];
        const vw = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > vw + 1) out.push({ kind: 'page scrolls sideways', text: `${document.documentElement.scrollWidth}px` });
        // a dismissed install card must stay gone (display rules must not override [hidden])
        const sheet = document.getElementById('install-sheet');
        if (sheet && sheet.getBoundingClientRect().height > 0) out.push({ kind: 'dismissed install card still visible', text: '#install-sheet' });
        const exempt = (el: Element) => !!el.closest('pre, code, .astro-code, .cell, .chart, svg, .table-wrap, nav.tabbar, .rail, [hidden], .sr-only, .skip-link, .toast');
        const visible = (el: Element) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
        };
        const textOf = (el: Element) => (el.textContent || '').replace(/\s+/g, ' ').trim();
        // squeezed text: a paragraph-like block over 60 characters rendered narrower than 160px
        for (const el of document.querySelectorAll('main p, main li, main td, main th, main dd, main h1, main h2, main h3, main summary, main blockquote')) {
          if (exempt(el) || !visible(el)) continue;
          const t = textOf(el);
          const w = el.getBoundingClientRect().width;
          if (t.length > 60 && w < 160) out.push({ kind: 'squeezed text', text: t.slice(0, 60), width: Math.round(w) });
        }
        // clipped text: anything whose text overflows a box that hides it
        for (const el of document.querySelectorAll('main *, header.topbar *')) {
          if (exempt(el) || !visible(el)) continue;
          const cs = getComputedStyle(el);
          const hides = cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.textOverflow === 'ellipsis';
          if (!hides) continue;
          if (el.scrollWidth > el.clientWidth + 2 && textOf(el)) out.push({ kind: 'clipped text', text: textOf(el).slice(0, 60) });
        }
        return out;
      });
      for (const p of problems) failures.push(`${r} · ${p.kind}${p.width ? ` (${p.width}px)` : ''}: ${p.text}`);
    }
    await ctx.close();
    expect(failures, failures.slice(0, 40).join('\n')).toEqual([]);
  });
}
