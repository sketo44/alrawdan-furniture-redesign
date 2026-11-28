// Hero scroll states with motion enabled, plus a rough frame-rate sample while scrolling.
import { chromium } from '@playwright/test';
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || 'docs/screenshots';
const b = await chromium.launch();
for (const [vn, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
  for (const lang of ['ar', 'en']) {
    const p = await b.newPage({ viewport: vp, isMobile: mobile, hasTouch: mobile });
    await p.goto(`${base}/${lang}/`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1800);
    const H = await p.evaluate(() => document.querySelector('[data-hero]').offsetHeight - innerHeight);
    for (const f of [0, 0.25, 0.55, 0.9]) {
      await p.evaluate(y => scrollTo(0, y), Math.round(H * f));
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${out}/motion-${vn}-${lang}-hero-${Math.round(f * 100)}.png` });
    }
    // FPS sample: smooth programmatic scroll through the hero and next sections.
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
    const fps = await p.evaluate(async () => {
      let frames = 0, worst = 0, last = performance.now();
      const t0 = last; let y = 0;
      await new Promise(res => {
        const tick = now => { frames++; worst = Math.max(worst, now - last); last = now; y += 18; scrollTo(0, y); if (now - t0 < 3000) requestAnimationFrame(tick); else res(); };
        requestAnimationFrame(tick);
      });
      return { fps: Math.round(frames / 3), worstFrameMs: Math.round(worst) };
    });
    console.log(vn, lang, JSON.stringify(fps));
    await p.close();
  }
}
await b.close();
