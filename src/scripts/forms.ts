// Demo forms: client-side validation, paper-plane send feedback (adapted from UI Moments "Paper Plane", MIT),
// and a success state. Nothing is transmitted: there is no action URL and no network request.
import { $, $$, motionOK, i18n, isRTL } from './env';
import { toast } from './toast';

const PHONE = /^(?:\+?966|00966|0)?5\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function wireValidation(form: HTMLFormElement) {
  const L = i18n().quote;
  form.noValidate = true;
  function check(field: HTMLElement) {
    const input = $<HTMLInputElement>('input,textarea', field);
    const err = $('.field__err', field);
    const v = input.value.trim();
    let msg = '';
    // Hidden fields (e.g. organisation name for an individual) are never required.
    if (field.closest('[hidden]')) { field.removeAttribute('data-invalid'); input.setAttribute('aria-invalid', 'false'); if (err) err.textContent = ''; return true; }
    if (input.required && !v) msg = L.required;
    else if (v && input.type === 'tel' && !PHONE.test(v.replace(/[\s-]/g, ''))) msg = L.phoneInvalid;
    else if (v && input.type === 'email' && !EMAIL.test(v)) msg = L.emailInvalid;
    field.toggleAttribute('data-invalid', !!msg);
    input.setAttribute('aria-invalid', String(!!msg));
    if (err) err.textContent = msg;
    return !msg;
  }
  const fields = () => $$('.field', form).filter(f => f.querySelector('input,textarea'));
  for (const f of fields()) {
    const input = $<HTMLInputElement>('input,textarea', f);
    input.addEventListener('blur', () => { if (input.value || f.hasAttribute('data-invalid')) check(f); });
    input.addEventListener('input', () => { if (f.hasAttribute('data-invalid')) check(f); });
  }
  /** Validates every field; focuses the first problem and returns false if any. */
  return function validate() {
    const bad = fields().filter(f => !check(f));
    if (bad.length) { $<HTMLInputElement>('input,textarea', bad[0]).focus(); toast({ title: L.fix }); }
    return !bad.length;
  };
}

export function mountForm(form: HTMLFormElement, opts: { beforeSend?: () => boolean; onSent?: (data: FormData) => void } = {}) {
  const validate = wireValidation(form);
  const btn = $<HTMLButtonElement>('[data-send]', form);
  const plane = $('.send-plane', btn);
  const label = $('[data-send-label]', btn);
  const success = document.getElementById(form.dataset.success || '') as HTMLElement | null;

  let busy = false;
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (busy) return;
    if (opts.beforeSend && !opts.beforeSend()) return;
    if (!validate()) return;
    busy = true;
    btn.dataset.done = '';
    btn.setAttribute('aria-disabled', 'true');
    const dx = isRTL() ? -70 : 70;
    if (motionOK()) plane.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${-dx / 16}px, 3px) rotate(${isRTL() ? -8 : 8}deg)`, opacity: 1, offset: .2 },
      { transform: `translate(${dx}px, -46px) rotate(${isRTL() ? 14 : -14}deg) scale(.5)`, opacity: 0 },
    ], { duration: 560, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    label.textContent = btn.dataset.sentLabel || '';
    const data = new FormData(form);
    window.setTimeout(() => {
      opts.onSent?.(data);
      if (success) {
        form.hidden = true;
        success.hidden = false;
        success.focus();
        if (motionOK()) success.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
      form.reset();
      delete btn.dataset.done; btn.removeAttribute('aria-disabled');
      label.textContent = btn.dataset.label || '';
      plane.getAnimations().forEach(a => a.cancel());
      busy = false;
    }, motionOK() ? 900 : 50);
  });

  success?.querySelector('[data-again]')?.addEventListener('click', () => {
    success.hidden = true; form.hidden = false;
    $<HTMLInputElement>('input', form).focus();
  });
}
