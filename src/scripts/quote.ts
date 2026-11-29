// Quote request (demo): list with photos, quantities, per-item notes, remove + undo; customer details with a
// saved draft; review step with edit; confirmation; WhatsApp-ready summary copied to the clipboard.
// Nothing is sent to the company or any service.
import * as store from './store';
import { mountStepper, stepperHTML } from './stepper';
import { wireValidation } from './forms';
import { toast } from './toast';
import { loadCatalog, type LiteProduct } from './catalog-client';
import { $, $$, i18n, motionOK, isRTL } from './env';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export async function mountQuote(root: HTMLElement) {
  const L = i18n();
  const Q = L.quote;
  const list = $('[data-qlist]', root);
  const empty = $('[data-qempty]', root);
  const skel = $('[data-qskel]', root);
  const total = $('[data-qtotal]', root);
  const form = $<HTMLFormElement>('[data-quote-form]', root);
  const stageEdit = $$('[data-stage-edit]', root);
  const stageReview = $('[data-stage-review]', root);
  const stageDone = $('[data-stage-done]', root);
  const steps = $$('[data-step-i]');
  let lite: Record<number, LiteProduct> = {};

  try { (await loadCatalog()).forEach(p => (lite[p.id] = p)); }
  catch { lite = {}; }
  skel.remove();

  /* ---------- list ---------- */
  function render() {
    const lines = store.read().filter(l => lite[l.id]);
    empty.hidden = lines.length > 0;
    list.hidden = lines.length === 0;
    total.textContent = String(lines.length);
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
        <details class="qrow__note"${l.note ? ' open' : ''}><summary>＋ ${esc(Q.addNote)}</summary>
          <textarea data-note maxlength="300" aria-label="${esc(Q.note)}: ${esc(p.name)}" placeholder="${esc(Q.note)}">${esc(l.note || '')}</textarea></details>
        <button type="button" class="qrow__rm" data-rm aria-label="${esc(Q.remove)}: ${esc(p.name)}">${esc(Q.remove)}</button>`;
      list.append(li);
      mountStepper(li.querySelector('[data-stepper]')!, v => store.setQty(l.id, v));
      li.querySelector<HTMLTextAreaElement>('[data-note]')!.addEventListener('input', e => store.setNote(l.id, (e.target as HTMLTextAreaElement).value));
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
      const a = row.animate([{ opacity: 1, transform: 'none', maxHeight: `${row.offsetHeight}px` }, { opacity: 0, transform: `translateX(${isRTL() ? -24 : 24}px)`, maxHeight: '0px', paddingBlock: '0px' }], { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' });
      a.onfinish = done;
    } else done();
    toast({ title: Q.removed, detail: lite[id]?.name, action: { label: Q.undo, onClick: () => { list.querySelector(`[data-id="${id}"]`)?.remove(); store.restore(before); } } });
  });
  store.subscribe(render);
  render();

  /* ---------- customer details (draft saved locally) ---------- */
  const validate = wireValidation(form);
  const orgField = $('[data-org-field]', form);
  const syncType = () => { orgField.hidden = (form.elements.namedItem('ctype') as RadioNodeList).value !== 'org'; };
  const draft = store.readDraft();
  for (const [k, v] of Object.entries(draft)) {
    const el = form.elements.namedItem(k);
    if (el instanceof RadioNodeList) el.value = v;
    else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.value = v;
  }
  syncType();
  form.addEventListener('input', () => { syncType(); store.writeDraft(Object.fromEntries(new FormData(form)) as Record<string, string>); });

  /* ---------- steps ---------- */
  function go(step: 0 | 1 | 2) {
    stageEdit.forEach(s => (s.hidden = step !== 0));
    stageReview.hidden = step !== 1;
    stageDone.hidden = step !== 2;
    steps.forEach((s, i) => { s.toggleAttribute('aria-current', i === step); if (i === step) s.setAttribute('aria-current', 'step'); s.classList.toggle('is-done', i < step); });
    const target = step === 1 ? stageReview : step === 2 ? stageDone : form;
    const top = (document.querySelector('.phead') as HTMLElement).getBoundingClientRect().bottom + scrollY - 80;
    scrollTo({ top: Math.max(0, top), behavior: motionOK() ? 'smooth' : 'auto' });
    if (step) { target.focus({ preventScroll: true }); if (motionOK()) target.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }); }
  }

  function data() {
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const lines = store.read().filter(l => lite[l.id]);
    return { f, lines };
  }
  function whoRows(f: Record<string, string>) {
    const rows: [string, string][] = [[Q.ctype, f.ctype === 'org' ? Q.org : Q.individual]];
    if (f.ctype === 'org' && f.org) rows.push([Q.orgName, f.org]);
    rows.push([Q.name, f.name], [Q.phone, f.phone]);
    if (f.email) rows.push([Q.email, f.email]);
    rows.push([Q.city, f.city]);
    if (f.notes) rows.push([Q.notes, f.notes]);
    return rows;
  }
  const itemsHTML = (lines: store.Line[]) => lines.map(l => {
    const p = lite[l.id];
    return `<li><img src="${p.thumb}" alt=""><span>${esc(p.name)} <span class="ltr-num muted">#${l.id}</span></span><b class="ltr-num">× ${l.qty}</b>${l.note ? `<span class="qsum__note">${esc(l.note)}</span>` : ''}</li>`;
  }).join('');

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!store.read().length) { toast({ title: Q.listEmpty }); return; }
    if (!validate()) return;
    const { f, lines } = data();
    $('[data-review-items]', root).innerHTML = itemsHTML(lines);
    $('[data-review-who]', root).innerHTML = whoRows(f).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    go(1);
  });
  $('[data-edit]', root).addEventListener('click', () => { go(0); $<HTMLInputElement>('#f-name').focus({ preventScroll: true }); });

  $('[data-confirm]', root).addEventListener('click', e => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (btn.hasAttribute('data-done')) return;
    const { f, lines } = data();
    btn.dataset.done = '';
    const plane = $('.send-plane', btn);
    const dx = isRTL() ? -70 : 70;
    if (motionOK()) plane.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, -46px) rotate(${isRTL() ? 14 : -14}deg) scale(.5)`, opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    window.setTimeout(() => {
      $('[data-qsummary]', root).innerHTML = itemsHTML(lines);
      $('[data-qwho]', root).textContent = [f.ctype === 'org' ? f.org : '', f.name, f.city].filter(Boolean).join(' — ');
      $<HTMLTextAreaElement>('[data-wa-text]', root).value = whatsapp(f, lines);
      store.clear();
      store.clearDraft();
      form.reset(); syncType();
      delete btn.dataset.done;
      plane.getAnimations().forEach(a => a.cancel());
      go(2);
    }, motionOK() ? 650 : 0);
  });

  function whatsapp(f: Record<string, string>, lines: store.Line[]) {
    const out = [`*${Q.waHead}*`, ''];
    for (const [k, v] of whoRows(f)) out.push(`${k}: ${v}`);
    out.push('', `*${Q.products}*`);
    lines.forEach((l, i) => {
      out.push(`${i + 1}) ${lite[l.id].name} (#${l.id}) — ${Q.qty}: ${l.qty}`);
      if (l.note) out.push(`   ${l.note}`);
    });
    return out.join('\n');
  }
  $('[data-copy-wa]', root).addEventListener('click', async () => {
    const ta = $<HTMLTextAreaElement>('[data-wa-text]', root);
    try { await navigator.clipboard.writeText(ta.value); toast({ title: Q.copied }); }
    catch { ta.focus(); ta.select(); toast({ title: Q.copyFail }); }
  });
  $('[data-again]', root).addEventListener('click', () => go(0));
}
