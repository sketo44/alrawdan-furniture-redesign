// Download every image referenced by the crawl. Prefer the original upload over the resized cache copy.
// Usage: node download.mjs <dataDir> <outDir>
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const [DATA, OUT] = process.argv.slice(2);
const ar = JSON.parse(await fs.readFile(`${DATA}/ar.json`, 'utf8'));
const urls = new Set();
for (const p of Object.values(ar.products)) [p.thumb, ...p.images, ...p.descImgs].forEach(u => u && urls.add(u));
ar.home.slides.forEach(u => urls.add(u));
ar.home.logos.forEach(([u]) => urls.add(u));
Object.values(ar.categories).forEach(c => { c.catImg && urls.add(c.catImg); c.imgsInDesc.forEach(u => urls.add(u)); });
urls.add('https://alrawdan-furniture.com/image/catalog/logo alrawdan.jpg');
ar.info.contact.imgs.forEach(u => urls.add(u));

const origOf = u => u.replace('/image/cache/catalog/', '/image/catalog/').replace(/-\d+x\d+(\.[a-zA-Z]+)$/, '$1');
const map = {};
await fs.mkdir(OUT, { recursive: true });
const list = [...urls];
async function grab(u) {
  for (const cand of [origOf(u), u]) {
    try {
      const r = await fetch(encodeURI(decodeURI(cand)), { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://alrawdan-furniture.com/' } });
      const ct = r.headers.get('content-type') || '';
      if (!r.ok || !ct.startsWith('image/')) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      const key = crypto.createHash('sha1').update(origOf(u)).digest('hex').slice(0, 12);
      const ext = ct.includes('png') ? 'png' : ct.includes('gif') ? 'gif' : 'jpg';
      await fs.writeFile(`${OUT}/${key}.${ext}`, buf);
      return { file: `${key}.${ext}`, from: cand, original: cand !== u, bytes: buf.length };
    } catch { }
  }
  return null;
}
for (let i = 0; i < list.length; i += 6) {
  const res = await Promise.all(list.slice(i, i + 6).map(grab));
  res.forEach((r, j) => { map[list[i + j]] = r; });
}
await fs.writeFile(`${DATA}/images.json`, JSON.stringify(map, null, 1));
const ok = Object.values(map).filter(Boolean);
console.log('total', list.length, 'ok', ok.length, 'originals', ok.filter(x => x.original).length, 'failed', list.filter(u => !map[u]));
