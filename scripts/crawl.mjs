// Crawl alrawdan-furniture.com (OpenCart) in AR and EN. Usage: node crawl.mjs <outDir>
import fs from 'node:fs/promises';
const OUT = process.argv[2];
const BASE = 'https://alrawdan-furniture.com/index.php?';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36';
const dec = s => (s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = s => dec((s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();

async function session(lang) {
  const r = await fetch(BASE + 'route=common/home', { headers: { 'User-Agent': UA } });
  const ck = (r.headers.getSetCookie?.() || []).map(c => c.split(';')[0]).join('; ');
  await r.text();
  const body = new URLSearchParams({ code: lang, redirect: 'https://alrawdan-furniture.com/index.php?route=common/home' });
  const r2 = await fetch(BASE + 'route=common/language/language', { method: 'POST', body, headers: { 'User-Agent': UA, Cookie: ck }, redirect: 'manual' });
  await r2.text();
  const ck2 = (r2.headers.getSetCookie?.() || []).map(c => c.split(';')[0]);
  return [ck, ...ck2].filter(Boolean).join('; ');
}
async function get(q, ck) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(BASE + q, { headers: { 'User-Agent': UA, Cookie: ck } });
      return await r.text();
    } catch (e) { await new Promise(r => setTimeout(r, 1500)); }
  }
  throw new Error('fail ' + q);
}
const content = h => { const i = h.indexOf('id="content"'); const j = h.indexOf('<footer', i); return i < 0 ? '' : h.slice(i, j < 0 ? undefined : j); };

const CATS = ['20', '57', '57_60', '57_61', '57_62', '57_64', '57_65', '57_66', '18', '34', '25', '63', '17', '24', '33'];

async function crawl(lang) {
  const ck = await session(lang);
  const out = { lang, categories: {}, products: {}, info: {}, home: {} };
  const home = await get('route=common/home', ck);
  out.home.title = strip((home.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
  out.home.nav = [...home.matchAll(/path=([\d_]+)"[^>]*>([^<]+)</g)].map(m => [m[1], dec(m[2]).trim()]);
  out.home.slides = [...home.matchAll(/<img src="(https:\/\/alrawdan-furniture\.com\/image\/cache\/catalog\/[^"]+-1140x380\.jpg)"/g)].map(m => m[1]);
  out.home.logos = [...home.matchAll(/<img src="([^"]+-130x100\.[a-zA-Z]+)"[^>]*alt="([^"]*)"/g)].map(m => [m[1], dec(m[2])]);
  out.home.featured = [...home.matchAll(/product_id=(\d+)/g)].map(m => m[1]);
  for (const p of CATS) {
    const h = content(await get(`route=product/category&path=${p}&limit=100`, ck));
    const name = strip((h.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1]);
    const desc = (h.match(/<div class="col-sm-10">([\s\S]*?)<\/div>\s*<\/div>/) || [])[1] || '';
    const catImg = (h.match(/<div class="col-sm-2"><img src="([^"]+)"/) || [])[1] || null;
    const subs = [...h.matchAll(/path=([\d_]+)">([^<]+)<\/a><\/li>/g)].map(m => [m[1], dec(m[2]).trim()]);
    const items = [...h.matchAll(/<div class="product-thumb">([\s\S]*?)<div class="button-group">/g)].map(m => {
      const b = m[1];
      return {
        id: (b.match(/product_id=(\d+)/) || [])[1],
        name: strip((b.match(/<h4>([\s\S]*?)<\/h4>/) || [])[1]),
        thumb: (b.match(/<img src="([^"]+)"/) || [])[1],
        short: strip((b.match(/<\/h4>\s*<p>([\s\S]*?)<\/p>/) || [])[1]),
      };
    });
    const text = strip(desc);
    const imgsInDesc = [...desc.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => dec(m[1]));
    const pdfs = [...desc.matchAll(/href="([^"]+\.pdf)"/gi)].map(m => dec(m[1]));
    const empty = /لا يوجد منتجات|There are no products/.test(h);
    out.categories[p] = { name, text, catImg, imgsInDesc, pdfs, subs, items: items.map(i => i.id), empty };
    for (const it of items) out.products[it.id] = { ...(out.products[it.id] || {}), ...it, cats: [...new Set([...(out.products[it.id]?.cats || []), p])] };
    console.error(lang, p, name, items.length);
  }
  const ids = Object.keys(out.products);
  for (let i = 0; i < ids.length; i += 4) {
    await Promise.all(ids.slice(i, i + 4).map(async id => {
      const h = content(await get(`route=product/product&product_id=${id}`, ck));
      const pr = out.products[id];
      pr.title = strip((h.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1]);
      pr.images = [...h.matchAll(/<a class="thumbnail" href="([^"]+)"/g)].map(m => dec(m[1]));
      const dm = h.match(/id="tab-description">([\s\S]*?)<\/div>\s*(<div class="tab-pane"|<\/div>)/);
      pr.desc = strip(dm ? dm[1] : '');
      pr.descImgs = dm ? [...dm[1].matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => dec(m[1])) : [];
      const lis = [...((h.match(/<h1>[\s\S]*?<ul class="list-unstyled">([\s\S]*?)<\/ul>/) || [])[1] || '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => strip(m[1]));
      pr.meta = lis;
      const spec = h.match(/id="tab-specification">([\s\S]*?)<\/div>/);
      pr.spec = spec ? strip(spec[1]) : '';
    }));
  }
  for (const iid of [3, 4, 5, 6]) {
    const h = content(await get(`route=information/information&information_id=${iid}`, ck));
    out.info[iid] = { title: strip((h.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1]), text: strip(h.replace(/<h1>[\s\S]*?<\/h1>/, '')), imgs: [...h.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => dec(m[1])) };
  }
  const c = content(await get('route=information/contact', ck));
  out.info.contact = { text: strip(c.replace(/<form[\s\S]*<\/form>/, '')), imgs: [...c.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => dec(m[1])), map: (c.match(/https:\/\/maps\.google[^"']+/) || [])[0] || null };
  const mf = content(await get('route=product/manufacturer', ck));
  out.info.manufacturers = strip(mf);
  return out;
}

const ar = await crawl('ar');
await fs.writeFile(`${OUT}/ar.json`, JSON.stringify(ar, null, 1));
const en = await crawl('en-gb');
await fs.writeFile(`${OUT}/en.json`, JSON.stringify(en, null, 1));
console.error('done', Object.keys(ar.products).length, Object.keys(en.products).length);
