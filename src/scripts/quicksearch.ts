// Quick product search (header button, "/" shortcut). Arabic and English, spelling-tolerant (normalize.ts),
// keyboard navigable, works on every page. Data is fetched on first open.
import { loadCatalog, type LiteProduct } from './catalog-client';
import { normalize, matches } from '../lib/normalize';
import { $, i18n, motionOK } from './env';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function mountQuickSearch() {
  const dlg = $<HTMLDialogElement>('[data-qs]');
  if (!dlg) return;
  const L = i18n().search;
  const input = $<HTMLInputElement>('[data-qs-input]', dlg);
  const list = $('[data-qs-results]', dlg);
  const status = $('[data-qs-status]', dlg);
  const all = $<HTMLAnchorElement>('[data-qs-all]', dlg);
  let items: LiteProduct[] = [];
  let active = -1;
  let opener: HTMLElement | null = null;

  function render() {
    const q = input.value;
    const nq = normalize(q);
    all.href = `${i18n().productsHref}${nq ? `?q=${encodeURIComponent(q.trim())}` : ''}`;
    if (!nq) { list.innerHTML = ''; status.textContent = L.hint; active = -1; return; }
    const hits = items.filter(p => matches(p.s, q))
      // Exact reference number first, then names that start with the query.
      .sort((a, b) => (String(b.id) === nq ? 1 : 0) - (String(a.id) === nq ? 1 : 0) || (normalize(b.name).startsWith(nq) ? 1 : 0) - (normalize(a.name).startsWith(nq) ? 1 : 0));
    status.textContent = hits.length ? `${hits.length} ${L.results}` : L.empty;
    list.innerHTML = hits.slice(0, 30).map((p, i) => `
      <li role="option" id="qs-o-${p.id}" aria-selected="${i === 0}">
        <a href="${p.href}" class="qs__hit" tabindex="-1">
          <span class="qs__thumb"><img src="${p.thumb}" alt="" loading="lazy" width="56" height="56"></span>
          <span class="qs__txt"><b>${esc(p.name)}</b><small>${esc(p.cat)} · <span class="ltr-num">#${p.id}</span>${p.n > 1 ? ` · ${p.n} ${L.photos}` : ''}</small></span>
        </a>
      </li>`).join('');
    active = hits.length ? 0 : -1;
    sync();
  }
  function sync() {
    const opts = Array.from(list.children) as HTMLElement[];
    opts.forEach((o, i) => o.setAttribute('aria-selected', String(i === active)));
    const cur = opts[active];
    input.setAttribute('aria-activedescendant', cur?.id ?? '');
    cur?.scrollIntoView({ block: 'nearest' });
  }

  async function open(from?: HTMLElement) {
    opener = from ?? (document.activeElement as HTMLElement);
    if (dlg.open) return;
    dlg.showModal();
    document.documentElement.classList.add('qs-open');
    if (motionOK()) dlg.querySelector('.qs__box')?.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
    input.focus();
    input.select();
    if (!items.length) {
      try { items = await loadCatalog(); render(); } catch { status.textContent = L.empty; }
    }
  }
  function close() {
    dlg.close();
  }
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('qs-open'); opener?.focus?.(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); }); // backdrop
  $('[data-qs-close]', dlg).addEventListener('click', close);
  let t = 0;
  input.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(render, 60); });
  input.addEventListener('keydown', e => {
    const n = list.children.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); active = (active + 1) % n; sync(); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); active = (active - 1 + n) % n; sync(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const a = list.children[active]?.querySelector('a') as HTMLAnchorElement | undefined;
      location.href = a ? a.href : all.href;
    }
  });
  document.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-qs-open]');
    if (b) { e.preventDefault(); open(b); }
  });
  document.addEventListener('keydown', e => {
    const el = document.activeElement as HTMLElement | null;
    const typing = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); open(); }
  });
}
