import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const lang of ['ar', 'en']) for (const p of ['', 'products', 'products/51', 'quote', 'contact', 'about', 'projects']) {
  test(`axe ${lang}/${p || 'home'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${lang}/${p ? p + '/' : ''}`);
    await page.waitForLoadState('networkidle');
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const serious = r.violations.filter(v => ['serious', 'critical'].includes(v.impact || ''));
    if (serious.length) console.log(JSON.stringify(serious.map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map(x => x.target.join(' ')) })), null, 1));
    expect(serious).toEqual([]);
  });
}
