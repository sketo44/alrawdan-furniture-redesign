// Slice a tall screenshot into viewable chunks: node scripts/slice.mjs <png> <outPrefix> [chunkH] [scaleW]
import sharp from 'sharp';
const [src, pre, ch = 1800, w = 720] = process.argv.slice(2);
const m = await sharp(src).metadata();
let i = 0;
for (let y = 0; y < m.height; y += +ch, i++) {
  const h = Math.min(+ch, m.height - y);
  await sharp(src).extract({ left: 0, top: y, width: m.width, height: h }).resize({ width: Math.min(+w, m.width) }).jpeg({ quality: 70 }).toFile(`${pre}-${i}.jpg`);
}
console.log(m.width, m.height, i);
