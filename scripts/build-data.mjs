// Turns the raw crawl of alrawdan-furniture.com (data/source/*.json) into src/data/catalog.json.
// Nothing here is invented: every name, description, availability and image comes from the crawl.
import fs from 'node:fs';

const ar = JSON.parse(fs.readFileSync('data/source/ar.json', 'utf8'));
const en = JSON.parse(fs.readFileSync('data/source/en.json', 'utf8'));
const img = JSON.parse(fs.readFileSync('data/source/images.json', 'utf8'));

// Source category id (OpenCart path) -> slug, display group and an original site banner (where one matches).
const CATS = [
  { path: '20', slug: 'desks', group: 'desks', en: 'Office Desks', banner: 'c9f1375bcd23.jpg' },
  { path: '57_60', slug: 'manager-chairs', group: 'chairs', en: 'Manager Chairs', banner: '139267697f7e.jpg' },
  { path: '57_61', slug: 'staff-chairs', group: 'chairs', en: 'Staff Chairs' },
  { path: '57_62', slug: 'visitor-chairs', group: 'chairs', en: 'Visitor Chairs' },
  { path: '57_64', slug: 'lecture-chairs', group: 'chairs', en: 'Student Chairs' },
  { path: '57_65', slug: 'lab-chairs', group: 'chairs', en: 'Laboratory Chairs' },
  { path: '57_66', slug: 'waiting-chairs', group: 'chairs', en: 'Waiting Chairs' },
  { path: '18', slug: 'meeting-tables', group: 'tables', en: 'Meeting Tables' },
  { path: '34', slug: 'sofa-sets', group: 'sofas', en: 'Sofa Sets', banner: '089b9c967a69.jpg' },
  { path: '25', slug: 'workstations', group: 'workstations', en: 'Workstations', banner: '9b3007e08484.jpg' },
  { path: '63', slug: 'theater-chairs', group: 'theater', en: 'Theater Chairs', banner: '81c14e41c185.jpg' },
];

// The only published review on the original site (product 51, read 2026-11-29 from
// index.php?route=product/product/review&product_id=51): 5 stars, author and text as published.
const REVIEWS = { 51: [{ author: 'احمد', date: '2017-12-18', rating: 5, text: 'ممتاز' }] };
// Listings on the original site with the same name, category and identical main photo (content audit).
// Kept as published; flagged for management to confirm. Not shown on the site.
const DUPLICATES = { 119: 118, 123: 122 };

const fileOf = u => img[u]?.file;
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const lines = s => (s || '').split('\n').map(l => l.replace(/^\s*\*\s*/, '').trim()).filter(Boolean);
const featured = new Set(ar.home.featured);

const categories = CATS.map(c => {
  const src = ar.categories[c.path];
  return { slug: c.slug, path: c.path, group: c.group, name: { ar: src.name.trim(), en: c.en }, banner: c.banner || null, count: src.items.length };
});

const products = [];
for (const c of CATS) {
  for (const id of ar.categories[c.path].items) {
    const pa = ar.products[id], pe = en.products[id];
    const images = [...new Set([pa.thumb, ...pa.images].map(fileOf).filter(Boolean))];
    const enLines = lines(pe.desc).filter(l => l.toLowerCase() !== pe.title.toLowerCase())
      .map(l => l.replace(/^mad in koria$/i, 'Made in Korea'));
    const avail = /2\s*-\s*3/.test(pa.meta.join(' ')) ? 'days' : 'stock';
    products.push({
      id: Number(id), cat: c.slug,
      name: { ar: pa.title.trim(), en: cap(pe.title.trim()) },
      desc: { ar: lines(pa.desc).filter(l => l !== pa.title.trim()), en: enLines },
      avail, images, featured: featured.has(id),
      reviews: REVIEWS[id] ?? [],
      possibleDuplicateOf: DUPLICATES[id] ?? null,
    });
  }
}

const site = {
  name: { ar: 'مؤسسة محمد عبد الله محمد الروضان للأثاث', en: 'Mohammed Abdullah Al-Rawdan Furniture Est.' },
  short: { ar: 'مؤسسة الروضان للأثاث', en: 'Al-Rawdan Furniture' },
  slogan: { ar: 'التميز شعارنا', en: 'Excellence is our motto' },
  address: {
    ar: ['طريق الملك عبد العزيز - خلف شركة الزاهد للمعدات الثقيلة', 'بريدة - القصيم - المملكة العربية السعودية'],
    en: ['King Abdul Aziz Road - Behind Al Zahid Heavy Equipment Company', 'Buraidah - Qassim - Saudi Arabia'],
  },
  phones: [
    { role: 'sales', number: '+966569822562', display: '0569822562' },
    { role: 'gm', number: '+966503981815', display: '0503981815' },
    { role: 'mobile', number: '+966568799384', display: '0568799384' },
  ],
  fax: '00966503981815',
  email: 'sales@alrawdan-furniture.com',
  hours: { ar: ['من 8 صباحاً إلى 1 مساءً', 'من 4 مساءً إلى 10 مساءً'], en: ['8:00 AM – 1:00 PM', '4:00 PM – 10:00 PM'] },
  catalogPdf: 'https://www.alrawdan-furniture.com/catlog.pdf',
  catalogPdfMB: 40,
  terms: {
    ar: ar.info[5].text.replace(/^.*?>\s*/s, '').trim(),
    en: en.info[5].text.replace(/^.*?>\s*/s, '').trim(),
  },
  privacy: {
    ar: ar.info[3].text.replace(/^.*?>\s*/s, '').trim(),
    en: en.info[3].text.replace(/^.*?>\s*/s, '').trim(),
  },
  delivery: { ar: ar.info[6].text.replace(/^.*?>\s*/s, '').trim() },
  logo: '8153abc87406.jpg',
  heroSlide: 'e66ea73a8379.jpg',
};

fs.mkdirSync('src/data', { recursive: true });
fs.writeFileSync('src/data/catalog.json', JSON.stringify({ site, categories, products }, null, 1));
console.log('categories', categories.length, 'products', products.length, 'featured', products.filter(p => p.featured).length,
  'images', new Set(products.flatMap(p => p.images)).size);
