// Shared environment helpers.
const rm = matchMedia('(prefers-reduced-motion: reduce)');
export const motionOK = () => !rm.matches;
export const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export const isRTL = () => document.documentElement.dir === 'rtl';
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Dict = Record<string, string>;
type I18n = { lang: 'ar' | 'en'; product: Dict; quote: Dict; toast: Dict; search: Dict; nav2: Dict; cta: Dict; quoteHref: string; productsHref: string; catalogUrl: string };
let cache: I18n | null = null;
export function i18n(): I18n {
  if (!cache) cache = JSON.parse(document.getElementById('i18n')!.textContent || '{}');
  return cache!;
}
