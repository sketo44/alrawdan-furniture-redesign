// Firefox screenshot of one element/region for visual review.
// node scripts/peek.mjs <url> <out.png> <width> <height> [selector] [--full]
import { firefox } from '@playwright/test';
const [url, out, w = '1440', h = '900', sel, flag] = process.argv.slice(2);
const b = await firefox.launch(process.env.FF_PATH ? { executablePath: process.env.FF_PATH } : {});
const p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: +w < 768, reducedMotion: 'reduce' });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url, { waitUntil: 'networkidle' });
if (sel && sel !== '-') { await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(700); await p.locator(sel).first().screenshot({ path: out }); }
else { await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); } scrollTo(0, 0); }); await p.waitForTimeout(800); await p.screenshot({ path: out, fullPage: flag === '--full' }); }
if (errs.length) console.log('ERRORS', errs);
await b.close();
