// 3D cover-flow gallery with drag/swipe, momentum and spring settling.
// Drag + spring physics: UI Moments helpers (MIT). RTL: "next" sits on the left.
import { bindDrag, springValue, rubberBand } from './um';
import { motionOK, isRTL, clamp } from './env';

export function mountCoverflow(root: HTMLElement) {
  const viewport = root.querySelector<HTMLElement>('[data-cf-viewport]')!;
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-cf-item]'));
  const nameEl = root.querySelector<HTMLAnchorElement>('[data-cf-name]')!;
  const catEl = root.querySelector<HTMLElement>('[data-cf-cat]')!;
  const countEl = root.querySelector<HTMLElement>('[data-cf-count]')!;
  const n = items.length;
  root.classList.add('is-ready');
  let active = -1;
  const unit = () => items[0].offsetWidth * 0.6;
  const sgn = () => (isRTL() ? -1 : 1);

  function paint([p]: number[]) {
    const w = items[0].offsetWidth, s = sgn();
    for (let i = 0; i < n; i++) {
      const o = i - p, a = Math.abs(o), c = clamp(o, -1, 1);
      const x = Math.sign(o) * (Math.min(a, 1) * 0.62 + Math.max(a - 1, 0) * 0.3) * w * s;
      const el = items[i];
      el.style.transform = `translate3d(${x}px, 0, ${-Math.min(a, 3.2) * 150}px) rotateY(${-c * 44 * s}deg)`;
      el.style.opacity = String(a > 3.4 ? 0 : 1 - Math.max(0, a - 2) * 0.55);
      el.style.zIndex = String(100 - Math.round(a * 10));
      el.style.filter = a > .5 ? `brightness(${1 - Math.min(a, 2) * 0.12})` : '';
    }
    const idx = clamp(Math.round(p), 0, n - 1);
    if (idx !== active) setActive(idx);
  }
  function setActive(i: number) {
    active = i;
    items.forEach((el, k) => {
      el.toggleAttribute('data-active', k === i);
      el.setAttribute('aria-hidden', String(k !== i));
      el.querySelector('a')?.setAttribute('tabindex', k === i ? '0' : '-1');
    });
    const it = items[i];
    nameEl.textContent = it.dataset.name || '';
    nameEl.href = it.dataset.href || '#';
    catEl.textContent = it.dataset.cat || '';
    countEl.textContent = `${i + 1} / ${n}`;
  }
  const pos = springValue([0], paint, motionOK);
  pos.set([0]);
  const go = (i: number, v = 0) => pos.to([clamp(i, 0, n - 1)], [v]);

  root.querySelector('[data-cf-prev]')!.addEventListener('click', () => go(Math.round(pos.value[0]) - 1));
  root.querySelector('[data-cf-next]')!.addEventListener('click', () => go(Math.round(pos.value[0]) + 1));
  viewport.addEventListener('keydown', e => {
    const fwd = isRTL() ? 'ArrowLeft' : 'ArrowRight', back = isRTL() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) { e.preventDefault(); go(active + 1); }
    else if (e.key === back) { e.preventDefault(); go(active - 1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(n - 1); }
  });

  let sx = 0, sp = 0, moved = 0;
  bindDrag(viewport, {
    horizontal: true,
    start: e => { pos.stop(); sx = e.clientX; sp = pos.value[0]; moved = 0; },
    move: e => {
      const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      pos.set([rubberBand(sp - (dx * sgn()) / unit(), 0, n - 1, 0.8)]);
    },
    end: (e, { released, vx }) => {
      if (released && moved < 6) {
        // A tap: open the centred product, or bring a side product to the centre.
        const hit = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest<HTMLElement>('[data-cf-item]');
        const i = hit ? items.indexOf(hit) : -1;
        if (i === active && hit) { (hit.querySelector('a') as HTMLAnchorElement).click(); return; }
        if (i >= 0) { go(i); return; }
      }
      const iv = -(vx * sgn()) / unit();
      go(Math.round(pos.value[0] + iv * 0.22), iv);
    },
  });
  // Mouse wheel / trackpad horizontal scroll.
  let wheelT = 0;
  viewport.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); pos.stop();
    pos.set([clamp(pos.value[0] + (e.deltaX * sgn()) / unit(), -0.3, n - 0.7)]);
    clearTimeout(wheelT); wheelT = window.setTimeout(() => go(Math.round(pos.value[0])), 120);
  }, { passive: false });
  addEventListener('resize', () => paint(pos.value));
}
