// Quote request page: renders the local list, quantity steppers, remove-with-undo and the demo form.
import * as store from './store';
import { mountStepper, stepperHTML } from './stepper';
import { mountForm } from './forms';
import { toast } from './toast';
import { $, i18n, motionOK } from './env';

type Lite = Record<string, { name: string; cat: string; href: string; thumb: string }>;

export function mountQuote(root: HTMLElement) {
  const L = i18n();
  const lite: Lite = JSON.parse(document.getElementById('catalog-lite')!.textContent || '{}');
  const list = $('[data-qlist]', root);
  const empty = $('[data-qempty]', root);
  const total = $('[data-qtotal]', root);
  const form = $<HTMLFormElement>('[data-quote-form]', root);
  const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

  function render() {
    const lines = store.read().filter(l => lite[l.id]);
    empty.hidden = lines.length > 0;
    list.hidden = lines.length === 0;
    total.textContent = String(lines.length);
    // Keep existing rows (and their stepper state); only add/remove what changed.
    const ids = new Set(lines.map(l => String(l.id)));
    for (const row of Array.from(list.children) as HTMLElement[]) if (!ids.has(row.dataset.id!)) row.remove();
    for (const l of lines) {
      if (list.querySelector(`[data-id="${l.id}"]`)) continue;
      const p = lite[l.id];
      const li = document.createElement('li');
      li.className = 'qrow'; li.dataset.id = String(l.id);
      li.innerHTML = `
        <a class="qrow__img" href="${p.href}"><img src="${p.thumb}" alt="" loading="lazy" width="96" height="96"></a>
        <div class="qrow__txt"><a href="${p.href}" class="qrow__name">${esc(p.name)}</a><span class="muted">${esc(p.cat)} · <span class="ltr-num">#${l.id}</span></span></div>
        ${stepperHTML(l.qty, `${L.product.qty}: ${esc(p.name)}`, L.product.decrease, L.product.increase)}
        <button type="button" class="qrow__rm" data-rm aria-label="${esc(L.quote.remove)}: ${esc(p.name)}">${esc(L.quote.remove)}</button>`;
      list.append(li);
      mountStepper(li.querySelector('[data-stepper]')!, v => store.setQty(l.id, v));
      if (motionOK()) li.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  }

  list.addEventListener('click', e => {
    const btn = (e.target as Element).closest('[data-rm]');
    if (!btn) return;
    const row = btn.closest<HTMLElement>('.qrow')!;
    const id = Number(row.dataset.id);
    const before = store.read();
    const done = () => store.remove(id);
    if (motionOK()) {
      const a = row.animate([{ opacity: 1, transform: 'none', maxHeight: `${row.offsetHeight}px` }, { opacity: 0, transform: 'translateX(24px)', maxHeight: '0px', paddingBlock: '0px' }], { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' });
      a.onfinish = done;
    } else done();
    toast({ title: L.quote.removed, detail: lite[id]?.name, action: { label: L.quote.undo, onClick: () => store.restore(before) } });
  });

  store.subscribe(render);
  render();

  mountForm(form, {
    beforeSend: () => {
      if (store.read().length) return true;
      toast({ title: L.quote.listEmpty });
      return false;
    },
    onSent: data => {
      const sum = $('[data-qsummary]', root);
      const lines = store.read();
      sum.innerHTML = lines.map(l => `<li><span>${esc(lite[l.id]?.name || '')} <span class="ltr-num muted">#${l.id}</span></span><b class="ltr-num">× ${l.qty}</b></li>`).join('');
      const who = $('[data-qwho]', root);
      who.textContent = [data.get('name'), data.get('city')].filter(Boolean).join(' — ');
      store.clear();
    },
  });
}
