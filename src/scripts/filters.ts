// Animated product filters: a sliding "leaf" indicator (adapted from UI Moments "Leaf Tabs", MIT)
// and FLIP re-layout of the grid with GSAP Flip.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { $, $$, motionOK } from './env';
import { matches } from '../lib/normalize';

gsap.registerPlugin(Flip);

export function mountFilters(root: HTMLElement) {
  const tabsEl = $('[data-filter-tabs]', root);
  const tabs = $$<HTMLButtonElement>('[data-group]', tabsEl);
  const leaf = $('.leaf', tabsEl);
  const subWrap = $('[data-subs]', root);
  const subs = $$<HTMLButtonElement>('[data-sub]', root);
  const search = $<HTMLInputElement>('[data-search-input]', root);
  const cards = $$('[data-pcard]', root);
  const countEl = $('[data-count-out]', root);
  const empty = $('[data-empty-state]', root);
  const reset = $('[data-reset]', root);
  const clear = root.querySelector<HTMLButtonElement>('[data-clear]');
  const activeLabel = root.querySelector<HTMLElement>('[data-active-label]');

  const params = new URLSearchParams(location.search);
  // A tab clicked before this module finished loading is queued by app.ts in data-pending.
  let group = root.dataset.pending || params.get('g') || 'all';
  let sub = root.dataset.pending ? '' : params.get('c') || '';
  delete root.dataset.pending;
  if (!tabs.some(t => t.dataset.group === group)) group = 'all';
  if (sub && !subs.some(s => s.dataset.sub === sub)) sub = '';
  search.value = params.get('q') || '';

  let leafAnim: Animation | undefined;
  function placeLeaf(animate: boolean) {
    const t = tabs.find(b => b.dataset.group === group)!;
    const to = { x: t.offsetLeft, w: t.offsetWidth };
    const from = { x: Number(leaf.dataset.x ?? to.x), w: Number(leaf.dataset.w ?? to.w) };
    leaf.style.transform = `translateX(${to.x}px)`; leaf.style.width = `${to.w}px`;
    leaf.dataset.x = String(to.x); leaf.dataset.w = String(to.w);
    leafAnim?.cancel();
    if (animate && motionOK() && from.x !== to.x) {
      const turn = to.x > from.x ? -180 : 180;
      leafAnim = leaf.animate([
        { transform: `translateX(${from.x}px) rotateY(0deg)`, width: `${from.w}px`, filter: 'brightness(1)' },
        { transform: `translateX(${(from.x + to.x) / 2}px) translateZ(14px) rotateY(${turn / 2}deg) scaleY(1.08)`, width: `${(from.w + to.w) / 2}px`, filter: 'brightness(.85)', offset: .5 },
        { transform: `translateX(${to.x}px) rotateY(${turn}deg)`, width: `${to.w}px`, filter: 'brightness(1)' },
      ], { duration: 480, easing: 'cubic-bezier(.45,.05,.25,1)' });
    }
  }

  function apply(animate = true) {
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.group === group)));
    subWrap.hidden = group !== 'chairs';
    if (group !== 'chairs') sub = '';
    subs.forEach(s => s.setAttribute('aria-pressed', String(s.dataset.sub === sub)));
    const q = search.value.trim();
    const state = animate && motionOK() ? Flip.getState(cards, { props: 'opacity' }) : null;
    let n = 0;
    for (const c of cards) {
      const ok = (group === 'all' || c.dataset.group === group) && (!sub || c.dataset.cat === sub) && matches(c.dataset.search || '', q);
      c.hidden = !ok; if (ok) n++;
    }
    countEl.textContent = String(n);
    empty.hidden = n > 0;
    // Active filters summary + one-tap clear.
    const parts = [group !== 'all' && tabs.find(t => t.dataset.group === group)?.firstChild?.textContent?.trim(), sub && subs.find(s => s.dataset.sub === sub)?.firstChild?.textContent?.trim(), q && `"${q}"`].filter(Boolean);
    if (activeLabel) activeLabel.textContent = parts.length ? ` · ${parts.join(' · ')}` : '';
    if (clear) clear.hidden = !parts.length;
    if (state) {
      Flip.from(state, {
        duration: .62, ease: 'power3.inOut', absolute: true, nested: true, stagger: { amount: .12 }, prune: true,
        onEnter: els => gsap.fromTo(els, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .5, ease: 'power2.out', delay: .12 }),
        onLeave: els => gsap.to(els, { opacity: 0, scale: .94, duration: .3, ease: 'power1.in' }),
      });
    }
    placeLeaf(animate);
    const p = new URLSearchParams();
    if (group !== 'all') p.set('g', group);
    if (sub) p.set('c', sub);
    if (q) p.set('q', q);
    history.replaceState(null, '', `${location.pathname}${p.size ? '?' + p : ''}`);
  }

  tabsEl.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-group]');
    if (!b || b.dataset.group === group) return;
    group = b.dataset.group!; apply();
  });
  tabsEl.addEventListener('keydown', e => {
    const i = tabs.findIndex(t => t === document.activeElement);
    if (i < 0) return;
    const rtl = document.documentElement.dir === 'rtl';
    const step = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault(); tabs[(i + step + tabs.length) % tabs.length].focus();
  });
  subWrap.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-sub]');
    if (!b) return;
    sub = sub === b.dataset.sub ? '' : b.dataset.sub!; apply();
  });
  let qt = 0;
  search.addEventListener('input', () => { clearTimeout(qt); qt = window.setTimeout(() => apply(), 180); });
  const clearAll = () => { group = 'all'; sub = ''; search.value = ''; apply(); search.focus(); };
  reset.addEventListener('click', clearAll);
  clear?.addEventListener('click', clearAll);
  empty.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-jump]');
    if (b) { group = b.dataset.jump!; sub = ''; search.value = ''; apply(); }
  });
  addEventListener('resize', () => placeLeaf(false));
  apply(false);
  root.classList.add('is-ready');
}
