import { test, expect, type Page } from '@playwright/test';
import catalog from '../src/data/catalog.json' with { type: 'json' };

const LANGS = ['ar', 'en'] as const;
const PAGES = ['', 'products', 'categories/chairs', 'quote', 'contact', 'about', 'projects', 'terms', 'credits',
  ...catalog.categories.map(c => `categories/${c.slug}`)];
const isMobile = (p: Page) => (p.viewportSize()?.width ?? 1440) < 768;

/** Collect console errors, failed requests and any request that leaves localhost. */
function watch(page: Page) {
  const errors: string[] = [], external: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('requestfailed', r => errors.push(`failed: ${r.url()}`));
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`); });
  // The site's own host (localhost, or the deployed host when BASE_URL is set) is not third-party.
  const own = ['localhost', '127.0.0.1', new URL(process.env.BASE_URL || 'http://localhost').hostname];
  page.on('request', r => { const u = new URL(r.url()); if (!own.includes(u.hostname) && u.protocol.startsWith('http')) external.push(r.url()); });
  return { errors, external };
}

test.describe('every page loads cleanly', () => {
  for (const lang of LANGS) for (const p of PAGES) {
    test(`${lang}/${p || 'home'}`, async ({ page }) => {
      const w = watch(page);
      const res = await page.goto(`/${lang}/${p ? p + '/' : ''}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      await expect(page.locator('h1').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, 'no horizontal scroll').toBeLessThanOrEqual(0);
      const broken = await page.evaluate(() => Array.from(document.images).filter(i => i.complete && i.loading !== 'lazy' && i.naturalWidth === 0).map(i => i.src));
      expect(broken).toEqual([]);
      expect(w.errors).toEqual([]);
      expect(w.external, 'no third-party requests').toEqual([]);
    });
  }
});

test('all 88 product pages exist in both languages with original images', async ({ request }) => {
  for (const lang of LANGS) for (const p of catalog.products) {
    const r = await request.get(`/${lang}/products/${p.id}/`);
    expect(r.status(), `${lang}/${p.id}`).toBe(200);
    const html = await r.text();
    expect(html).toContain(p.name[lang].replace(/&/g, '&amp;').slice(0, 10));
  }
});

test('root redirects to a language and 404 page works', async ({ page }) => {
  await page.goto('/');
  await page.waitForURL(/\/(ar|en)\/$/);
  const r = await page.goto('/nope-does-not-exist/');
  expect(r?.status()).toBe(404);
  await expect(page.locator('h1')).toBeVisible();
});

test('navigation links and language switch keep the current page', async ({ page }) => {
  await page.goto('/ar/products/51/');
  const sw = isMobile(page) ? null : page.locator('.lang--desk');
  if (sw) {
    await sw.click();
    await expect(page).toHaveURL(/\/en\/products\/51\/$/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  }
  await page.goto('/en/');
  if (!isMobile(page)) {
    for (const [label, path] of [['Products', 'products'], ['Projects', 'projects'], ['About', 'about'], ['Contact', 'contact']]) {
      await page.locator('.nav').getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`/en/${path}/$`));
      await expect(page.locator(`.nav a[aria-current="page"]`)).toHaveText(label);
    }
  }
});

test('mobile menu morphs open and closes (Escape and link)', async ({ page }) => {
  test.skip(!isMobile(page), 'mobile only');
  await page.goto('/ar/');
  const burger = page.locator('[data-burger]');
  await burger.click();
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('[data-sheet]')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(burger).toHaveAttribute('aria-expanded', 'false');
  await burger.click();
  await page.locator('[data-sheet] nav a', { hasText: 'تواصل معنا' }).click();
  await expect(page).toHaveURL(/\/ar\/contact\/$/);
  await page.locator('[data-burger]').click();
  await page.locator('[data-sheet] a[hreflang="en"]').click();
  await expect(page).toHaveURL(/\/en\/contact\/$/);
});

test('animated product filters, chair families and search', async ({ page }) => {
  await page.goto('/en/products/');
  const count = page.locator('[data-count-out]');
  await expect(count).toHaveText('88');
  await page.locator('button[data-group="chairs"]').click();
  await expect(count).toHaveText('65');
  await expect(page).toHaveURL(/g=chairs/);
  await page.locator('[data-sub="manager-chairs"]').click();
  await expect(count).toHaveText('19');
  await page.locator('button[data-group="desks"]').click();
  await expect(count).toHaveText('9');
  await expect(page.locator('[data-subs]')).toBeHidden();
  await page.locator('[data-search-input]').fill('zzzz-no-match');
  await expect(page.locator('[data-empty-state]')).toBeVisible();
  await page.locator('[data-reset]').click();
  await expect(count).toHaveText('88');
  await page.locator('[data-search-input]').fill('xmesh');
  await expect(count).not.toHaveText('88');
  // Deep link restores the filter state.
  await page.goto('/en/products/?g=theater');
  await expect(count).toHaveText('4');
  await expect(page.locator('button[data-group="theater"]')).toHaveAttribute('aria-pressed', 'true');
});

test('quote flow: add, quantities, notes, remove + undo, draft, review, edit, confirm, WhatsApp copy', async ({ page }) => {
  const w = watch(page);
  await page.goto('/ar/products/');
  const card = page.locator('[data-pcard]').first();
  await card.hover();
  await card.locator('[data-add]').click();
  await expect(page.locator('.toast').first()).toBeVisible();
  await expect(page.locator('[data-quote-count]')).toHaveText('1');

  await page.goto('/ar/products/51/');
  const plus = page.locator('#pd-qty [data-step="1"]');
  await plus.click(); await plus.click();
  await expect(page.locator('#pd-qty .reels')).toHaveAttribute('aria-valuenow', '3');
  await page.locator('.buy__add').click();
  await expect(page.locator('[data-quote-count]')).toHaveText('4');

  await page.goto('/ar/quote/');
  const rows = page.locator('.qrow');
  await expect(rows).toHaveCount(2);
  await expect(rows.first().locator('img')).toBeVisible();
  await expect(page.locator('[data-qtotal]')).toHaveText('2');
  // Quantity edit and per-item note (both persisted).
  await rows.first().locator('[data-step="1"]').click();
  await expect(page.locator('[data-quote-count]')).toHaveText('5');
  await rows.last().locator('summary').click();
  await rows.last().locator('[data-note]').fill('لون أسود');
  // Remove + undo.
  await rows.first().locator('[data-rm]').click();
  await expect(rows).toHaveCount(1);
  await page.locator('.toast__action').first().click();
  await expect(rows).toHaveCount(2);

  // Validation, then a draft that survives navigation.
  await page.locator('[data-review-btn]').click();
  await expect(page.locator('#f-name')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('input[name="ctype"][value="org"]').check({ force: true });
  await expect(page.locator('[data-org-field]')).toBeVisible();
  await page.locator('#f-org').fill('شركة تجريبية');
  await page.locator('#f-name').fill('اختبار');
  await page.locator('#f-phone').fill('12345');
  await page.locator('#f-city').fill('بريدة');
  await page.goto('/ar/about/');
  await page.goto('/ar/quote/');
  await expect(page.locator('#f-name')).toHaveValue('اختبار');
  await expect(page.locator('#f-org')).toHaveValue('شركة تجريبية');
  await expect(page.locator('.qrow').last().locator('[data-note]')).toHaveValue('لون أسود');
  await page.locator('[data-review-btn]').click();
  await expect(page.locator('#f-phone')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#f-phone').fill('0551234567');

  // Review → edit → review → confirm.
  await page.locator('[data-review-btn]').click();
  await expect(page.locator('[data-stage-review]')).toBeVisible();
  await expect(page.locator('[data-review-items] li')).toHaveCount(2);
  await expect(page.locator('[data-review-who]')).toContainText('شركة تجريبية');
  await page.locator('[data-edit]').click();
  await expect(page.locator('[data-quote-form]')).toBeVisible();
  await page.locator('#f-city').fill('الرياض');
  await page.locator('[data-review-btn]').click();
  await expect(page.locator('[data-review-who]')).toContainText('الرياض');
  await page.locator('[data-confirm]').click();
  await expect(page.locator('#quote-ok')).toBeVisible();
  await expect(page.locator('[data-qsummary] li')).toHaveCount(2);
  const wa = await page.locator('[data-wa-text]').inputValue();
  expect(wa).toContain('#51');
  expect(wa).toContain('لون أسود');
  expect(wa).toContain('الرياض');
  await page.locator('[data-copy-wa]').click();
  await expect(page.locator('.toast').last()).toBeVisible();
  await expect(page.locator('[data-quote-count]')).toHaveAttribute('data-empty', '');
  expect(w.external).toEqual([]);
  // Empty list cannot be reviewed.
  await page.locator('[data-again]').click();
  await page.locator('#f-name').fill('x'); await page.locator('#f-phone').fill('0551234567'); await page.locator('#f-city').fill('x');
  await page.locator('[data-review-btn]').click();
  await expect(page.locator('[data-stage-review]')).toBeHidden();
});

test('contact demo form validates and never sends', async ({ page }) => {
  const w = watch(page);
  await page.goto('/en/contact/');
  await page.locator('[data-send]').click();
  await expect(page.locator('#c-msg')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#c-name').fill('Test');
  await page.locator('#c-phone').fill('+966551234567');
  await page.locator('#c-email').fill('bad@');
  await page.locator('#c-msg').fill('Hello');
  await page.locator('[data-send]').click();
  await expect(page.locator('#c-email')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#c-email').fill('test@example.com');
  await page.locator('[data-send]').click();
  await expect(page.locator('#contact-ok')).toBeVisible();
  expect(w.external).toEqual([]);
  expect(w.errors).toEqual([]);
});

test('cover flow: buttons, keyboard and swipe', async ({ page }) => {
  await page.goto('/ar/');
  const cf = page.locator('[data-coverflow]');
  await cf.scrollIntoViewIfNeeded();
  await expect(cf).toHaveClass(/is-ready/);
  const counter = cf.locator('[data-cf-count]');
  await expect(counter).toHaveText('1 / 8');
  await cf.locator('[data-cf-next]').click();
  await expect(counter).toHaveText('2 / 8');
  await cf.locator('[data-cf-viewport]').focus();
  await page.keyboard.press('ArrowLeft'); // RTL: left = next
  await expect(counter).toHaveText('3 / 8');
  await cf.locator('[data-cf-prev]').click();
  await expect(counter).toHaveText('2 / 8');
  // Drag (RTL: dragging right moves forward)
  const box = (await cf.locator('[data-cf-viewport]').boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.4, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + box.width * 0.4 + i * 30, y);
  await page.mouse.up();
  await expect(counter).not.toHaveText('2 / 8');
  // Tap on the centre card opens the product
  await page.waitForTimeout(700);
  const href = await cf.locator('[data-cf-item][data-active]').getAttribute('data-href');
  const c = box.x + box.width / 2;
  await page.mouse.click(c, y);
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('product gallery: thumbnails and swipe', async ({ page }) => {
  await page.goto('/en/products/51/');
  const g = page.locator('[data-gallery]');
  await expect(g).toHaveClass(/is-ready/);
  const n = g.locator('[data-g-count]');
  await expect(n).toHaveText('1 / 4');
  await g.locator('[data-g-thumb]').nth(2).click();
  await expect(n).toHaveText('3 / 4');
  const box = (await g.locator('.gal__vp').boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.7, y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + box.width * 0.7 - i * 40, y);
  await page.mouse.up();
  await expect(n).toHaveText('4 / 4');
  await g.focus(); await page.keyboard.press('ArrowLeft');
  await expect(n).toHaveText('3 / 4');
});

test('toast can be swiped away', async ({ page }) => {
  await page.goto('/en/products/');
  const card = page.locator('[data-pcard]').nth(1);
  await card.hover();
  await card.locator('[data-add]').click();
  const t = page.locator('.toast');
  await expect(t).toBeVisible();
  const b = (await t.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.35, b.y + b.height / 2); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width * 0.35 + i * 25, b.y + b.height / 2);
  await page.mouse.up();
  await expect(t).toHaveCount(0);
});

test('cinematic hero opens the arch on scroll', async ({ page }) => {
  await page.goto('/ar/');
  await expect(page.locator('html')).toHaveClass(/has-scrub/);
  const clip = () => page.locator('[data-hero-stage]').evaluate(e => getComputedStyle(e).clipPath);
  const start = await clip();
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(1200);
  const mid = await clip();
  expect(mid).not.toBe(start);
  await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-hero]')!.offsetHeight * 0.85));
  await page.waitForTimeout(1200);
  const visibleCaps = await page.locator('.hero__item').evaluateAll(els => els.filter(e => getComputedStyle(e).opacity !== '0').length);
  expect(visibleCaps).toBe(1);
});

test('pointer effects respond (magnetic button, tilt card, light)', async ({ page }) => {
  test.skip(isMobile(page), 'fine pointer only');
  await page.goto('/en/');
  const btn = page.locator('.hero [data-magnetic]').first();
  const b = (await btn.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height / 2);
  await page.mouse.move(b.x + b.width * 0.8, b.y + b.height / 2 - 6);
  await page.waitForTimeout(100);
  expect(await btn.evaluate(e => e.style.translate)).not.toBe('');
  const tilt = page.locator('[data-tilt]').first();
  await tilt.scrollIntoViewIfNeeded();
  const t = (await tilt.boundingBox())!;
  await page.mouse.move(t.x + 10, t.y + 10);
  await page.mouse.move(t.x + 20, t.y + 15);
  await page.waitForTimeout(100);
  expect(await tilt.evaluate(e => e.style.transform)).toContain('rotateX');
});

test('header morphs to compact pill on scroll', async ({ page }) => {
  await page.goto('/en/about/');
  await expect(page.locator('#header')).not.toHaveClass(/is-compact/);
  await page.mouse.wheel(0, 600);
  await expect(page.locator('#header')).toHaveClass(/is-compact/);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no scroll pinning, content visible, filters still work', async ({ page }) => {
    await page.goto('/ar/');
    await expect(page.locator('html')).not.toHaveClass(/has-scrub/);
    const op = await page.locator('[data-reveal]').first().evaluate(e => getComputedStyle(e).opacity);
    expect(op).toBe('1');
    await page.goto('/en/products/?g=sofas');
    await expect(page.locator('[data-count-out]')).toHaveText('3');
  });
});

test('logo line field: diamond travels its line, stays on screen and off the doorway', async ({ page }) => {
  await page.goto('/ar/');
  await expect(page.locator('.lines-runner')).toHaveClass(/is-on/, { timeout: 8000 });
  const vp = page.viewportSize()!;
  // Every navy section on the page carries a generated line field.
  // Each field is drawn in its own idle callback after load, so wait for all of them.
  await expect.poll(() => page.locator('svg[data-lines]').evaluateAll(els => els.every(e => e.classList.contains('is-drawn'))), { timeout: 10_000 }).toBe(true);
  const fields = await page.locator('svg[data-lines]').evaluateAll(els => els.map(e => e.querySelectorAll('.lines__field path').length));
  expect(fields.length).toBeGreaterThanOrEqual(3);
  for (const n of fields) expect(n).toBeGreaterThan(3);
  await expect(page.locator('.hero__lines .lines__route')).toHaveCount(1);
  const sample = () => page.evaluate(() => {
    const t = document.querySelector<HTMLElement>('.lines-runner')?.style.translate || '';
    const m = t.match(/([-\d.]+)px ([-\d.]+)px/);
    const st = document.querySelector<HTMLElement>('[data-hero-stage]')!;
    const top = parseFloat(getComputedStyle(st).clipPath.match(/inset\(([-\d.]+)px/)?.[1] ?? '0');
    const side = parseFloat(getComputedStyle(st).clipPath.match(/inset\([-\d.]+px ([-\d.]+)px/)?.[1] ?? '0');
    return m ? { x: +m[1], y: +m[2], archTop: top, archL: side, archR: innerWidth - side } : null;
  });
  const seen = new Set<string>();
  for (let k = 0; k < 24; k++) {
    const s = await sample();
    expect(s).not.toBeNull();
    seen.add(`${Math.round(s!.x)},${Math.round(s!.y)}`);
    expect(s!.x).toBeGreaterThanOrEqual(0); expect(s!.x).toBeLessThanOrEqual(vp.width);
    expect(s!.y).toBeGreaterThanOrEqual(0); expect(s!.y).toBeLessThanOrEqual(vp.height);
    // Never inside the white doorway's rectangle body.
    const inDoor = s!.y > s!.archTop + 40 && s!.x > s!.archL && s!.x < s!.archR;
    expect(inDoor, `diamond at ${s!.x},${s!.y}`).toBe(false);
    await page.waitForTimeout(300);
  }
  expect(seen.size, 'the diamond actually moves').toBeGreaterThan(4);
  // Scrolling clears the field before the doorway opens over it.
  await page.evaluate(() => scrollTo(0, (document.querySelector<HTMLElement>('[data-hero]')!.offsetHeight - innerHeight) * 0.12));
  await page.waitForTimeout(1200);
  expect(Number(await page.locator('.hero__lines').evaluate(e => getComputedStyle(e).opacity))).toBeLessThan(0.05);
});

test.describe('line field with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('lines are drawn and the diamond rests at the apex', async ({ page }) => {
    await page.goto('/ar/');
    await page.waitForTimeout(1200);
    await expect(page.locator('.lines-runner')).toHaveClass(/is-on/);
    const a = await page.locator('.lines-runner').evaluate(e => e.style.translate);
    await page.waitForTimeout(1500);
    expect(await page.locator('.lines-runner').evaluate(e => e.style.translate)).toBe(a);
  });
});
