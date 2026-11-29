import { test, expect, type Page } from '@playwright/test';
import catalog from '../src/data/catalog.json' with { type: 'json' };

const isMobile = (p: Page) => (p.viewportSize()?.width ?? 1440) < 768;

test('quick search: Arabic spelling variants, English, reference number, keyboard', async ({ page }) => {
  await page.goto('/ar/');
  if (isMobile(page)) {
    await page.locator('[data-burger]').click();
    await page.locator('.sheet [data-qs-open]').click();
  } else {
    await page.keyboard.press('/');
  }
  const dlg = page.locator('[data-qs]');
  await expect(dlg).toBeVisible();
  const input = page.locator('[data-qs-input]');
  const status = page.locator('[data-qs-status]');
  // كرسي (ي) must find products spelled كرسى (ى) in the source.
  await input.fill('كرسي شبك');
  await expect(page.locator('[data-qs-results] li').first()).toBeVisible();
  const n1 = await page.locator('[data-qs-results] li').count();
  await input.fill('كرسى شبك');
  await expect.poll(() => page.locator('[data-qs-results] li').count()).toBe(n1);
  await input.fill('xmesh');
  await expect(page.locator('[data-qs-results]')).toContainText('#51');
  await input.fill('51');
  await expect(page.locator('[data-qs-results] li').first()).toContainText('#51');
  await input.fill('zzzz');
  await expect(status).toContainText(/لا توجد/);
  await input.fill('مكتب');
  await expect(page.locator('[data-qs-results] li').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/ar\/products\/\d+\/$/);
});

test('products page: normalized search, active-filter summary and clear-all', async ({ page }) => {
  await page.goto('/ar/products/');
  const count = page.locator('[data-count-out]');
  await page.locator('[data-search-input]').fill('كرسي انتظار');
  await expect(count).not.toHaveText('88');
  const n = Number(await count.innerText());
  expect(n).toBeGreaterThan(0);
  await expect(page.locator('[data-clear]')).toBeVisible();
  await page.locator('[data-clear]').click();
  await expect(count).toHaveText('88');
  await expect(page.locator('[data-clear]')).toBeHidden();
  await page.locator('button[data-group="tables"]').click();
  await expect(count).toHaveText('3');
  await page.locator('[data-search-input]').fill('qqqq');
  await expect(page.locator('[data-empty-state]')).toBeVisible();
  await page.locator('[data-empty-state] [data-jump="sofas"]').click();
  await expect(count).toHaveText('3');
  await expect(page.locator('button[data-group="sofas"]')).toHaveAttribute('aria-pressed', 'true');
});

test('product page: zoom viewer, photos, review, previous/next', async ({ page }) => {
  await page.goto('/ar/products/51/');
  await expect(page.locator('.review')).toContainText('ممتاز');
  await expect(page.locator('.review__stars')).toHaveAttribute('aria-label', /5/);
  await page.locator('[data-zoom-open]').click();
  const zv = page.locator('dialog.zv');
  await expect(zv).toBeVisible();
  await expect(zv.locator('[data-zv-count]')).toHaveText('1 / 4');
  const img = zv.locator('[data-zv-img]');
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await zv.locator('[data-zv-next]').click();
  await expect(zv.locator('[data-zv-count]')).toHaveText('2 / 4');
  await zv.locator('[data-zv-in]').click();
  await expect(zv.locator('[data-zv-stage]')).toHaveClass(/is-zoomed/);
  await zv.locator('[data-zv-out]').click();
  await page.keyboard.press('Escape');
  await expect(zv).toBeHidden();
  // Previous / next within the category.
  const next = page.locator('.pnav__next');
  const href = await next.getAttribute('href');
  await next.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('product cards: second photo on hover and photo count', async ({ page }) => {
  test.skip(isMobile(page), 'hover only');
  await page.goto('/en/categories/manager-chairs/');
  const card = page.locator('.pcard--alt').first();
  await expect(card.locator('.pcard__count')).toBeVisible();
  await card.hover();
  await expect.poll(() => card.locator('.pcard__alt').evaluate(e => getComputedStyle(e).opacity)).toBe('1');
});

test('catalog PDF link on the home page responds with a PDF', async ({ page, request }) => {
  await page.goto('/ar/');
  const href = await page.locator('.band--cat a.btn').getAttribute('href');
  expect(href).toContain('catlog.pdf');
  const r = await request.get(href!, { headers: { Range: 'bytes=0-1023' } });
  expect([200, 206]).toContain(r.status());
  expect(r.headers()['content-type']).toContain('pdf');
});

test('floating quote bar appears on phones once the list has items', async ({ page }) => {
  test.skip(!isMobile(page), 'phones only');
  await page.goto('/ar/products/');
  await expect(page.locator('[data-qbar]')).toBeHidden();
  await page.locator('[data-pcard]').first().locator('[data-add]').click();
  await expect(page.locator('[data-qbar]')).toBeVisible();
  await expect(page.locator('[data-qbar-count]')).toHaveText('1');
  await page.locator('[data-qbar]').click();
  await expect(page).toHaveURL(/\/ar\/quote\/$/);
});

test('smooth scroll is active on desktop and image reveal opens on scroll', async ({ page }) => {
  test.skip(isMobile(page), 'mouse/trackpad only');
  await page.goto('/ar/');
  await expect(page.locator('html')).toHaveClass(/lenis/, { timeout: 8000 });
  const fig = page.locator('.spaces__img');
  await fig.scrollIntoViewIfNeeded();
  await expect(fig).toHaveClass(/is-in/);
});

for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
  test(`no horizontal overflow at ${width}px (AR + EN key pages)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 768 });
    const page = await ctx.newPage();
    for (const path of ['/ar/', '/en/', '/ar/products/', '/ar/products/51/', '/ar/categories/chairs/', '/ar/quote/', '/en/contact/', '/ar/projects/', '/ar/about/']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(over, `${path} at ${width}`).toBeLessThanOrEqual(0);
      // Header controls never overlap each other.
      const overlap = await page.evaluate(() => {
        const els = [...document.querySelectorAll<HTMLElement>('.brand, .header__actions > *')].filter(e => e.offsetParent && e.getBoundingClientRect().width);
        const r = els.map(e => e.getBoundingClientRect());
        for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
          const a = r[i], b = r[j];
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) return true;
        }
        return false;
      });
      expect(overlap, `header overlap ${path} at ${width}`).toBe(false);
    }
    await ctx.close();
  });
}

test('every product page renders its title and main photo (AR + EN)', async ({ page }) => {
  test.skip(isMobile(page), 'run once');
  test.setTimeout(10 * 60_000);
  for (const lang of ['ar', 'en'] as const) for (const p of catalog.products) {
    await page.goto(`/${lang}/products/${p.id}/`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toHaveText(p.name[lang]);
    const main = page.locator('.gal__slide img').first();
    await expect.poll(() => main.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { message: `${lang}/${p.id} image` }).toBe(true);
    expect(await page.locator('.gal__slide').count()).toBe(p.images.length);
  }
});

test('every category page lists exactly its products', async ({ page }) => {
  test.skip(isMobile(page), 'run once');
  for (const c of catalog.categories) {
    await page.goto(`/ar/categories/${c.slug}/`);
    await expect(page.locator('[data-pcard]')).toHaveCount(c.count);
  }
  await page.goto('/ar/categories/chairs/');
  await expect(page.locator('[data-pcard]')).toHaveCount(catalog.categories.filter(c => c.group === 'chairs').reduce((s, c) => s + c.count, 0));
});

test('no product price or 0.00 anywhere', async ({ page }) => {
  for (const path of ['/ar/products/', '/en/products/', '/ar/products/63/', '/en/products/51/']) {
    await page.goto(path);
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/0\.00|\$\s?\d|ر\.س|SAR\s?\d/);
  }
});
