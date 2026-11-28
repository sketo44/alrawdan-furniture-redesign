// Smoke-check a deployed copy: node scripts/live-check.mjs https://user.github.io/repo
import { chromium } from '@playwright/test';
const base = (process.argv[2] || '').replace(/\/$/, '');
const host = new URL(base).hostname;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [], external = [];
p.on('pageerror', e => errors.push(String(e)));
p.on('console', m => m.type() === 'error' && errors.push(m.text()));
p.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
p.on('request', r => { const h = new URL(r.url()).hostname; if (h && h !== host) external.push(r.url()); });

await p.goto(base + '/');
await p.waitForURL(/\/(ar|en)\/$/);
console.log('root ->', p.url());
for (const path of ['/ar/', '/en/', '/ar/products/', '/en/products/51/', '/ar/categories/chairs/', '/ar/quote/', '/en/contact/', '/ar/about/', '/ar/projects/']) {
  const r = await p.goto(base + path, { waitUntil: 'networkidle' });
  const imgs = await p.evaluate(() => Array.from(document.images).filter(i => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').length);
  console.log(r.status(), path, 'h1:', (await p.locator('h1').first().innerText()).replace(/\s+/g, ' ').slice(0, 40), 'brokenImgs:', imgs);
}
// One real interaction on the live copy: add to quote, then see it in the list.
await p.goto(base + '/en/products/51/');
await p.locator('.buy__add').click();
await p.locator('.toast').waitFor();
await p.goto(base + '/en/quote/');
console.log('quote rows:', await p.locator('.qrow').count(), 'motion has-scrub on home:', await (async () => { await p.goto(base + '/ar/'); await p.waitForTimeout(1500); return p.evaluate(() => document.documentElement.classList.contains('has-scrub')); })());
const nf = await p.goto(base + '/missing-page/');
console.log('404 status:', nf.status());
console.log('errors:', errors.filter(e => !e.includes('missing-page')), 'external:', external);
await b.close();
