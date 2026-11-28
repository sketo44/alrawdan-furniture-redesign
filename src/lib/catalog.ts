import data from '../data/catalog.json';
import type { ImageMetadata } from 'astro';
import type { Lang } from './i18n';

export type Product = (typeof data.products)[number];
export type Category = (typeof data.categories)[number];
export const site = data.site;
export const categories = data.categories;
export const products = data.products;

export const groups = ['desks', 'chairs', 'tables', 'sofas', 'workstations', 'theater'] as const;
export type Group = (typeof groups)[number];

const media = import.meta.glob<ImageMetadata>('/src/assets/media/*', { eager: true, import: 'default' });
export function img(file: string): ImageMetadata {
  const m = media[`/src/assets/media/${file}`];
  if (!m) throw new Error(`Missing media file ${file}`);
  return m;
}

export const catBySlug = (s: string) => categories.find(c => c.slug === s)!;
export const productById = (id: number) => products.find(p => p.id === id);
export const inCat = (slug: string) => products.filter(p => p.cat === slug);
export const inGroup = (g: string) => products.filter(p => catBySlug(p.cat).group === g);
export const groupCats = (g: string) => categories.filter(c => c.group === g);

/** The first category of a group carries its landing page; chairs get a group-level overview. */
export function groupCover(g: string): string {
  const cat = groupCats(g).find(c => c.banner);
  return cat?.banner ?? inGroup(g)[0].images[0];
}

export const pname = (p: Product, l: Lang) => p.name[l];
export const cname = (c: Category, l: Lang) => c.name[l];
