// Content audit: compare the site's catalog with a fresh crawl of the original site.
// Usage: node scripts/audit.mjs <freshCrawlDir>   → prints findings as JSON
import fs from 'node:fs';
import crypto from 'node:crypto';
const dir = process.argv[2];
const cat = JSON.parse(fs.readFileSync('src/data/catalog.json', 'utf8'));
const ar = JSON.parse(fs.readFileSync(`${dir}/ar.json`, 'utf8'));
const en = JSON.parse(fs.readFileSync(`${dir}/en.json`, 'utf8'));
const imgMap = JSON.parse(fs.readFileSync('data/source/images.json', 'utf8'));
const out = { counts: {}, missing: [], extra: [], nameMismatch: [], imageMismatch: [], descMismatch: [], categoryMismatch: [], dupNames: [], dupImages: [], categoryCounts: [], productsWithoutImage: [], contact: {} };

const siteIds = new Set(cat.products.map(p => String(p.id)));
const srcIds = new Set(Object.keys(ar.products));
out.counts = { siteProducts: siteIds.size, sourceProducts: srcIds.size, siteCategories: cat.categories.length, sourceCategoriesWithProducts: Object.values(ar.categories).filter(c => c.items.length).length };
for (const id of srcIds) if (!siteIds.has(id)) out.missing.push(id);
for (const id of siteIds) if (!srcIds.has(id)) out.extra.push(id);

const fileOf = u => imgMap[u]?.file;
const origKey = u => u.replace('/image/cache/catalog/', '/image/catalog/').replace(/-\d+x\d+(\.[a-zA-Z]+)$/, '$1');
for (const p of cat.products) {
  const a = ar.products[p.id], e = en.products[p.id];
  if (!a) continue;
  if (a.title.trim() !== p.name.ar) out.nameMismatch.push({ id: p.id, lang: 'ar', site: p.name.ar, source: a.title });
  if (e.title.trim().toLowerCase() !== p.name.en.toLowerCase()) out.nameMismatch.push({ id: p.id, lang: 'en', site: p.name.en, source: e.title });
  const srcImgs = [...new Set([a.thumb, ...a.images].map(origKey))];
  const siteImgs = p.images;
  const srcFiles = srcImgs.map(k => Object.entries(imgMap).find(([u]) => origKey(u) === k)?.[1]?.file).filter(Boolean);
  if (srcFiles.length !== siteImgs.length || srcFiles.some((f, i) => f !== siteImgs[i])) out.imageMismatch.push({ id: p.id, site: siteImgs, source: srcFiles, sourceUrls: srcImgs.length });
  if (!siteImgs.length) out.productsWithoutImage.push(p.id);
  const arLines = a.desc.split('\n').map(l => l.replace(/^\s*\*\s*/, '').trim()).filter(Boolean).filter(l => l !== a.title.trim());
  if (JSON.stringify(arLines) !== JSON.stringify(p.desc.ar)) out.descMismatch.push({ id: p.id, site: p.desc.ar, source: arLines });
  const srcCat = Object.entries(ar.categories).find(([, c]) => c.items.includes(String(p.id)))?.[0];
  const siteCat = cat.categories.find(c => c.slug === p.cat)?.path;
  if (srcCat !== siteCat) out.categoryMismatch.push({ id: p.id, site: siteCat, source: srcCat });
}
// Same Arabic name + same main photo = likely a duplicate listing on the original site.
const byName = {};
for (const p of cat.products) (byName[`${p.cat}|${p.name.ar}`] ??= []).push(p.id);
out.dupNames = Object.entries(byName).filter(([, v]) => v.length > 1).map(([k, v]) => ({ key: k, ids: v }));
// Identical image bytes used as the main photo of more than one product.
const hash = f => crypto.createHash('sha1').update(fs.readFileSync(`src/assets/media/${f}`)).digest('hex');
const byImg = {};
for (const p of cat.products) (byImg[hash(p.images[0])] ??= []).push(p.id);
out.dupImages = Object.values(byImg).filter(v => v.length > 1);
for (const c of cat.categories) out.categoryCounts.push({ slug: c.slug, site: cat.products.filter(p => p.cat === c.slug).length, source: ar.categories[c.path].items.length, nav: (ar.home.nav.find(([p]) => p === c.path)?.[1].match(/\((\d+)\)/) || [])[1] ?? null });
out.contact = { sourceText: ar.categories['33'].text, contactPage: ar.info.contact.text.replace(/^.*?>\s*/s, '') };
console.log(JSON.stringify(out, null, 1));
