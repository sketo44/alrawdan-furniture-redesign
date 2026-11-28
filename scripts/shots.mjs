// Screenshot pass: node scripts/shots.mjs [baseUrl] [outDir] [filter]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'docs/screenshots';
const filter = process.argv[4] || '';
fs.mkdirSync(out, { recursive: true });
const pages = ['', 'products', 'products/51', 'categories/chairs', 'categories/workstations', 'quote', 'contact', 'about', 'projects'];
const views = { desktop: { width: 1440, height: 900 }, tablet: { width: 768, height: 1024 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch();
for (const [vn, vp] of Object.entries(views)) {
  const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce', deviceScaleFactor: 1, isMobile: vn === 'mobile', hasTouch: vn !== 'desktop' });
  const page = await ctx.newPage();
  for (const lang of ['ar', 'en']) for (const p of pages) {
    const name = `${vn}-${lang}-${(p || 'home').replace(/\//g, '_')}`;
    if (filter && !name.includes(filter)) continue;
    await page.goto(`${base}/${lang}/${p ? p + '/' : ''}`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) console.log('OVERFLOW', name, overflow);
  }
  await ctx.close();
}
await browser.close();
console.log('done');
