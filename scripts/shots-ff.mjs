// Full-page Firefox screenshots for the visual audit and the delivery report.
// node scripts/shots-ff.mjs <baseUrl> <outDir> [filter]
import { firefox } from '@playwright/test';
import sharp from 'sharp';
import fs from 'node:fs';
const [base = 'http://localhost:4321', out = 'docs/screenshots/final', filter = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const pages = ['', 'products', 'products/51', 'categories/chairs', 'quote', 'contact', 'about', 'projects'];
const plan = [
  ...['ar', 'en'].flatMap(l => pages.map(p => ({ w: 1440, h: 900, l, p }))),
  ...['ar', 'en'].flatMap(l => pages.map(p => ({ w: 390, h: 844, l, p }))),
  ...[360, 430, 768, 1024, 1920].flatMap(w => ['', 'products', 'products/51'].map(p => ({ w, h: w < 768 ? 800 : 1000, l: 'ar', p }))),
];
const b = await firefox.launch(process.env.FF_PATH ? { executablePath: process.env.FF_PATH } : {});
const issues = [];
for (const { w, h, l, p } of plan) {
  const name = `${w}-${l}-${(p || 'home').replace(/\//g, '_')}`;
  if (filter && !name.includes(filter)) continue;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 768, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', e => issues.push(`${name}: ${e}`));
  page.on('console', m => m.type() === 'error' && issues.push(`${name}: ${m.text()}`));
  await page.goto(`${base}/${l}/${p ? p + '/' : ''}`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); });
  await page.waitForTimeout(700);
  const png = await page.screenshot({ fullPage: true });
  await sharp(png).resize({ width: Math.min(w, 1000) }).jpeg({ quality: 70, mozjpeg: true }).toFile(`${out}/${name}.jpg`);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) issues.push(`${name}: horizontal overflow ${over}px`);
  await ctx.close();
}
await b.close();
console.log(issues.length ? issues.join('\n') : 'no console errors, no overflow');
