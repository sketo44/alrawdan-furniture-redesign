// Compact product records (with small WebP thumbnails) used by quick search and the quote list.
import { getImage } from 'astro:assets';
import { products, catBySlug, img } from './catalog';
import { href, type Lang } from './i18n';
import { normalize } from './normalize';

export type LiteProduct = { id: number; name: string; cat: string; slug: string; group: string; href: string; thumb: string; s: string; n: number };

export async function liteProducts(lang: Lang): Promise<LiteProduct[]> {
  return Promise.all(products.map(async p => {
    const c = catBySlug(p.cat);
    const thumb = await getImage({ src: img(p.images[0]), width: 192, format: 'webp', quality: 75 });
    return {
      id: p.id, name: p.name[lang], cat: c.name[lang], slug: c.slug, group: c.group,
      href: href(lang, `products/${p.id}`), thumb: thumb.src, n: p.images.length,
      // Search across both languages, the category and the reference number.
      s: normalize(`${p.name.ar} ${p.name.en} ${c.name.ar} ${c.name.en} ${p.desc.ar.join(' ')} ${p.desc.en.join(' ')} ${p.id}`),
    };
  }));
}
