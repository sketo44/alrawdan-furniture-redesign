// Site-wide behaviour. Heavier modules (GSAP, Flip, cover flow, quote page) load only where needed.
import * as store from './store';
import { toast } from './toast';
import { mountPointer } from './pointer';
import { mountStepper } from './stepper';
import { mountQuickSearch } from './quicksearch';
import { $, $$, motionOK, i18n } from './env';

const L = i18n();
mountQuickSearch();
// Opening search from the phone menu closes the menu first.
document.addEventListener('click', e => {
  if ((e.target as Element).closest('.sheet [data-qs-open]')) $<HTMLButtonElement>('[data-burger]')?.click();
}, true);

/* Prototype ribbon */
const proto = $('#proto');
if (sessionStorage.getItem('proto-hidden')) proto.hidden = true;
$('[data-proto-close]')?.addEventListener('click', () => { proto.hidden = true; sessionStorage.setItem('proto-hidden', '1'); });

/* Morphing header: full bar at the top, floating compact pill after scrolling */
const header = $('#header');
const setOffset = () => document.documentElement.style.setProperty('--header-offset', `${header.offsetHeight}px`);
setOffset(); addEventListener('resize', setOffset);
let lastY = -1;
const onScroll = () => {
  const y = scrollY;
  if ((y > 24) !== (lastY > 24)) header.classList.toggle('is-compact', y > 24);
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* Mobile menu: burger morphs to a close mark, sheet opens as a circle from the button */
const burger = $<HTMLButtonElement>('[data-burger]');
const sheet = $('[data-sheet]');
function setMenu(open: boolean) {
  const r = burger.getBoundingClientRect();
  sheet.style.setProperty('--ox', `${r.left + r.width / 2}px`);
  sheet.style.setProperty('--oy', `${r.top + r.height / 2}px`);
  burger.setAttribute('aria-expanded', String(open));
  const lbl = burger.querySelector<HTMLElement>('[data-burger-label]');
  if (lbl) lbl.textContent = (open ? burger.dataset.labelClose : burger.dataset.labelOpen) || '';
  sheet.classList.toggle('is-open', open);
  header.classList.toggle('is-menu', open);
  sheet.inert = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) $('a', sheet).focus({ preventScroll: true });
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
sheet.addEventListener('click', e => { if ((e.target as Element).closest('a')) setMenu(false); });

/* Skeleton → image */
const shimmerIO = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('in-view', e.isIntersecting); }, { rootMargin: '100px' });
for (const m of $$('[data-media]')) {
  const img = $<HTMLImageElement>('img', m);
  const done = () => { m.classList.add('is-loaded'); shimmerIO.unobserve(m); m.classList.remove('in-view'); };
  shimmerIO.observe(m);
  if (img.complete && img.naturalWidth) done();
  else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
}

/* Lightweight reveals (CSS transitions, IntersectionObserver) */
const io = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
$$('[data-reveal], [data-img-reveal]').forEach(el => io.observe(el));

/* Quote counter in the header */
const pill = $('[data-quote-pill]');
const countEl = $('[data-quote-count]');
function paintCount(bump = false) {
  const n = store.count();
  countEl.textContent = String(n);
  countEl.toggleAttribute('data-empty', n === 0);
  if (bump && motionOK()) { pill.classList.remove('is-bumped'); void pill.offsetWidth; pill.classList.add('is-bumped'); }
  // Floating quote bar (phones): visible once the list has something in it.
  const bar = $('[data-qbar]');
  if (bar) {
    bar.hidden = n === 0;
    $('[data-qbar-count]', bar).textContent = String(n);
    if (bump && n && motionOK()) bar.animate([{ transform: 'translateY(8px) scale(.97)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }
}
paintCount();
store.subscribe(() => paintCount(true));

/* Add-to-quote buttons (cards and product page) */
document.addEventListener('click', e => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('[data-add]');
  if (!btn) return;
  const id = Number(btn.dataset.add);
  const qtyFrom = btn.dataset.qtyFrom ? $(btn.dataset.qtyFrom) : null;
  const qty = Number(qtyFrom?.getAttribute('aria-valuenow') || 1);
  store.add(id, qty);
  const img = (btn.closest('[data-pcard], [data-product]')?.querySelector('img') as HTMLImageElement | null);
  if (motionOK()) btn.animate([{ scale: 1 }, { scale: .82 }, { scale: 1.08 }, { scale: 1 }], { duration: 480, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  toast({ title: L.product.added, detail: `${btn.dataset.name}${qty > 1 ? ` × ${qty}` : ''}`, thumb: img?.currentSrc || img?.src, action: { label: L.product.viewQuote, href: L.quoteHref } });
});

/* Shared-element page transition: the clicked product image morphs into the product page hero */
document.addEventListener('click', e => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-vt-link]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const host = a.closest('[data-pcard], [data-cf-item]');
  const img = host?.querySelector<HTMLElement>('[data-vt-img]');
  $$('[data-vt-img]').forEach(i => (i.style.viewTransitionName = ''));
  if (img) img.style.viewTransitionName = 'product-hero';
});
addEventListener('pageshow', () => $$('[data-vt-img]').forEach(i => (i.style.viewTransitionName = '')));

/* Standalone steppers (product page) */
$$('[data-stepper]').forEach(s => mountStepper(s));

/* Pointer effects */
mountPointer();

/* Smooth scrolling (mouse/trackpad only, never with reduced motion), loaded after the page is ready */
if (motionOK() && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const go = () => import('./smooth').then(m => m.mountSmooth());
  document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
}

/* Hero ornament from the logo (static; also drawn with reduced motion) */
const heroEl = $('[data-hero]');
if (heroEl) import('./hero-lines').then(m => m.drawHeroLines(heroEl));
/* Line field from the logo on navy sections */
const fields = $$<SVGSVGElement>('[data-lines]');
if (fields.length) import('./lines').then(m => fields.forEach(f => m.mountLines(f)));

/* Lazy feature modules */
if (motionOK() && $('[data-split], [data-hero], [data-count]')) import('./motion').then(m => m.mountMotion());
const cf = $('[data-coverflow]');
if (cf) import('./coverflow').then(m => m.mountCoverflow(cf));
const filters = $('[data-filters]');
if (filters) {
  const early = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement>('button[data-group]');
    if (b && !filters.classList.contains('is-ready')) filters.dataset.pending = b.dataset.group;
  };
  filters.addEventListener('click', early);
  import('./filters').then(m => { m.mountFilters(filters); filters.removeEventListener('click', early); });
}
const quote = $('[data-quote]');
if (quote) import('./quote').then(m => m.mountQuote(quote));
const contact = $<HTMLFormElement>('[data-contact-form]');
if (contact) import('./forms').then(m => m.mountForm(contact));
const gallery = $('[data-gallery]');
if (gallery) {
  import('./gallery').then(m => m.mountGallery(gallery));
  import('./zoom').then(m => m.mountZoom(gallery));
}
