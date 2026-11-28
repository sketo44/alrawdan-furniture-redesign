// Pointer-driven effects: magnetic buttons, tilt cards, follow-the-light surfaces.
// Only on devices with a fine hovering pointer and when motion is allowed.
import { springValue } from './um';
import { $$, motionOK, finePointer, clamp } from './env';

function raf<T extends unknown[]>(fn: (...a: T) => void) {
  let f = 0, last: T;
  return (...a: T) => { last = a; if (!f) f = requestAnimationFrame(() => { f = 0; fn(...last); }); };
}

export function mountPointer() {
  if (!finePointer() || !motionOK()) return;

  for (const el of $$('[data-magnetic]')) {
    const s = springValue([0, 0], ([x, y]) => { el.style.translate = `${x}px ${y}px`; }, motionOK);
    const move = raf((e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      s.set([clamp(dx * 0.28, -12, 12), clamp(dy * 0.35, -9, 9)]);
    });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', () => s.to([0, 0]));
  }

  for (const el of $$('[data-tilt]')) {
    const s = springValue([0, 0], ([rx, ry]) => { el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; }, motionOK);
    const move = raf((e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      s.set([-ny * 7, nx * 9]);
      el.style.setProperty('--gx', `${(nx + .5) * 100}%`);
      el.style.setProperty('--gy', `${(ny + .5) * 100}%`);
    });
    el.addEventListener('pointerenter', () => el.style.setProperty('--go', '1'));
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', () => { s.to([0, 0]); el.style.setProperty('--go', '0'); });
  }

  for (const el of $$('[data-light]')) {
    const move = raf((e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    el.addEventListener('pointerenter', () => el.style.setProperty('--lo', '1'));
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', () => el.style.setProperty('--lo', '0'));
  }
}
