// Quote list kept only in this browser (localStorage). Nothing is sent anywhere.
export type Line = { id: number; qty: number; note?: string };
const KEY = 'alrawdan-quote-v1';
const listeners = new Set<(l: Line[]) => void>();

export function read(): Line[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => Number.isFinite(x?.id) && x.qty > 0) : [];
  } catch { return []; }
}
function write(l: Line[], notify = true) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage disabled: list lives for this page only */ }
  if (notify) listeners.forEach(fn => fn(l));
}
export function add(id: number, qty = 1) {
  const l = read();
  const hit = l.find(x => x.id === id);
  if (hit) hit.qty = Math.min(99, hit.qty + qty); else l.push({ id, qty: Math.min(99, qty) });
  write(l);
}
export function setQty(id: number, qty: number) { write(read().map(x => (x.id === id ? { ...x, qty } : x))); }
/** Notes change on every keystroke; they don't need to re-render the list. */
export function setNote(id: number, note: string) { write(read().map(x => (x.id === id ? { ...x, note: note.slice(0, 300) } : x)), false); }
export function remove(id: number) { write(read().filter(x => x.id !== id)); }
export function restore(l: Line[]) { write(l); }
export function clear() { write([]); }
export const count = () => read().reduce((s, x) => s + x.qty, 0);
export function subscribe(fn: (l: Line[]) => void) { listeners.add(fn); return () => listeners.delete(fn); }
window.addEventListener('storage', e => { if (e.key === KEY) listeners.forEach(fn => fn(read())); });

// Draft of the contact form, so details survive navigating away to add more products.
const DRAFT = 'alrawdan-quote-draft-v1';
export const readDraft = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(DRAFT) || '{}'); } catch { return {}; } };
export const writeDraft = (d: Record<string, string>) => { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { } };
export const clearDraft = () => { try { localStorage.removeItem(DRAFT); } catch { } };
