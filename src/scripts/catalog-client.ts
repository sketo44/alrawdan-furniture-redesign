// Lazily fetched, cached product index (src/pages/[lang]/catalog.json.ts).
import { i18n } from './env';
import type { LiteProduct } from '../lib/lite';
export type { LiteProduct };

let cache: Promise<LiteProduct[]> | null = null;
export function loadCatalog(): Promise<LiteProduct[]> {
  cache ??= fetch(i18n().catalogUrl).then(r => {
    if (!r.ok) throw new Error(`catalog ${r.status}`);
    return r.json();
  });
  return cache;
}
