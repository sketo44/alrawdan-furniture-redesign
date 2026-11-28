// Animated, swipe-dismissable toasts. Spring + drag helpers come from UI Moments (MIT).
import { bindDrag, rubberBand, springValue } from './um';
import { motionOK, i18n } from './env';

type Opts = { title: string; detail?: string; thumb?: string; action?: { label: string; href?: string; onClick?: () => void }; timeout?: number };
const MAX = 3;

export function toast(o: Opts) {
  const region = document.querySelector<HTMLElement>('[data-toasts]');
  if (!region) return;
  while (region.children.length >= MAX) region.firstElementChild?.remove();

  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.tabIndex = -1;
  if (o.thumb) {
    const t = document.createElement('span'); t.className = 'toast__thumb';
    const i = document.createElement('img'); i.src = o.thumb; i.alt = ''; i.draggable = false; t.append(i); el.append(t);
  }
  const body = document.createElement('span'); body.className = 'toast__body';
  const b = document.createElement('b'); b.textContent = o.title; body.append(b);
  if (o.detail) { const s = document.createElement('small'); s.textContent = o.detail; body.append(s); }
  el.append(body);
  if (o.action) {
    const a = document.createElement(o.action.href ? 'a' : 'button') as HTMLAnchorElement & HTMLButtonElement;
    a.className = 'toast__action'; a.textContent = o.action.label;
    if (o.action.href) a.href = o.action.href; else a.type = 'button';
    a.addEventListener('click', () => { o.action!.onClick?.(); dismiss(); });
    el.append(a);
  }
  const x = document.createElement('button'); x.type = 'button'; x.className = 'toast__x'; x.setAttribute('aria-label', i18n().toast.close);
  x.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  x.addEventListener('click', () => dismiss());
  el.append(x);
  region.append(el);

  // Spring in from below.
  const pos = springValue([0], ([v]: number[]) => { el.style.translate = `${v}px 0`; el.style.opacity = String(1 - Math.min(1, Math.abs(v) / 240)); }, motionOK);
  if (motionOK()) el.animate([{ transform: 'translateY(24px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,1.25,.35,1)' });

  let timer = 0, gone = false, startX = 0;
  const arm = () => { clearTimeout(timer); timer = window.setTimeout(dismiss, o.timeout ?? 4200); };
  function dismiss(dir = 0) {
    if (gone) return; gone = true; clearTimeout(timer);
    const out = motionOK()
      ? el.animate([{ opacity: el.style.opacity || 1 }, { transform: dir ? `translateX(${dir * 60}px)` : 'translateY(14px) scale(.96)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' })
      : null;
    out ? (out.onfinish = () => el.remove()) : el.remove();
  }
  el.addEventListener('pointerenter', () => clearTimeout(timer));
  el.addEventListener('pointerleave', arm);
  el.addEventListener('focusin', () => clearTimeout(timer));
  el.addEventListener('focusout', arm);
  // Swipe sideways to dismiss (touch and mouse).
  bindDrag(el, {
    horizontal: true, native: true,
    start: (e: PointerEvent) => { if ((e.target as Element).closest('a,button')) return false; clearTimeout(timer); pos.stop(); startX = e.clientX; },
    move: (e: PointerEvent) => pos.set([rubberBand(e.clientX - startX, -400, 400)]),
    end: (_e: PointerEvent, { vx }: { vx: number }) => {
      const v = pos.value[0];
      if (Math.abs(v) > 90 || Math.abs(vx) > 600) dismiss(Math.sign(v || vx));
      else { pos.to([0], [vx]); arm(); }
    },
  });
  arm();
  return dismiss;
}
