// Product gallery: swipe between photos (touch or mouse drag), thumbnails, keyboard arrows.
import { bindDrag, springValue, rubberBand } from './um';
import { $, $$, motionOK, isRTL, clamp } from './env';

export function mountGallery(root: HTMLElement) {
  const track = $('[data-g-track]', root);
  const slides = $$('[data-g-slide]', root);
  const thumbs = $$<HTMLButtonElement>('[data-g-thumb]', root);
  const counter = $('[data-g-count]', root);
  const n = slides.length;
  if (n < 2) return;
  root.classList.add('is-ready');
  const vp = track.parentElement as HTMLElement;
  const w = () => vp.offsetWidth;
  const sgn = () => (isRTL() ? 1 : -1);
  let active = 0;

  const pos = springValue([0], ([p]) => {
    track.style.transform = `translate3d(${p * w() * sgn()}px,0,0)`;
    const i = clamp(Math.round(p), 0, n - 1);
    if (i !== active) setActive(i);
  }, motionOK);
  function setActive(i: number) {
    active = i;
    slides.forEach((s, k) => s.setAttribute('aria-hidden', String(k !== i)));
    thumbs.forEach((t, k) => t.setAttribute('aria-current', String(k === i)));
    counter.textContent = `${i + 1} / ${n}`;
  }
  const go = (i: number, v = 0) => pos.to([clamp(i, 0, n - 1)], [v]);
  setActive(0); pos.set([0]);

  thumbs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  root.addEventListener('keydown', e => {
    const fwd = isRTL() ? 'ArrowLeft' : 'ArrowRight', back = isRTL() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) { e.preventDefault(); go(active + 1); }
    if (e.key === back) { e.preventDefault(); go(active - 1); }
  });
  let sx = 0, sp = 0;
  bindDrag(vp, {
    horizontal: true,
    start: e => { pos.stop(); sx = e.clientX; sp = pos.value[0]; },
    move: e => pos.set([rubberBand(sp + ((e.clientX - sx) * sgn()) / w(), 0, n - 1, 0.35)]),
    end: (_e, { vx }) => {
      const iv = (vx * sgn()) / w();
      const p = pos.value[0];
      const target = Math.abs(iv) > 0.6 ? (iv > 0 ? Math.ceil(p) : Math.floor(p)) : Math.round(p);
      go(target, iv);
    },
  });
  addEventListener('resize', () => pos.set([active]));
}
