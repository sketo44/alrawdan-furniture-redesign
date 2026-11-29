// Full-screen product image viewer: pinch / wheel / double-tap zoom, pan, swipe between photos,
// keyboard (← → + − Esc). Uses the high-resolution original photos listed by the page in JSON.
import { i18n, motionOK, isRTL, clamp } from './env';

type Shot = { src: string; w: number; h: number; alt: string };

export function mountZoom(gallery: HTMLElement) {
  const data = gallery.querySelector<HTMLScriptElement>('[data-zoom-data]');
  if (!data) return;
  const shots: Shot[] = JSON.parse(data.textContent || '[]');
  const L = i18n().nav2;
  let index = 0, s = 1, tx = 0, ty = 0, opener: HTMLElement | null = null;

  const dlg = document.createElement('dialog');
  dlg.className = 'zv';
  dlg.setAttribute('aria-label', L.zoom);
  dlg.innerHTML = `
    <div class="zv__stage" data-zv-stage><img class="zv__img" data-zv-img alt="" draggable="false"></div>
    <div class="zv__bar">
      <span class="zv__count ltr-num" data-zv-count></span>
      <span class="zv__hint">${L.zoomHint}</span>
      <div class="zv__btns">
        <button type="button" class="zv__btn" data-zv-out aria-label="−">−</button>
        <button type="button" class="zv__btn" data-zv-in aria-label="+">+</button>
        <button type="button" class="zv__btn zv__close" data-zv-close aria-label="${L.closeZoom}">✕</button>
      </div>
    </div>
    <button type="button" class="zv__nav zv__prev" data-zv-prev aria-label="${L.prev}"></button>
    <button type="button" class="zv__nav zv__next" data-zv-next aria-label="${L.next}"></button>`;
  document.body.append(dlg);
  const stage = dlg.querySelector<HTMLElement>('[data-zv-stage]')!;
  const img = dlg.querySelector<HTMLImageElement>('[data-zv-img]')!;
  const count = dlg.querySelector<HTMLElement>('[data-zv-count]')!;
  dlg.querySelectorAll<HTMLElement>('.zv__nav').forEach(b => (b.hidden = shots.length < 2));

  // Base size: the photo fitted (contain) into the stage; s scales from there.
  const fit = () => {
    const r = stage.getBoundingClientRect(), sh = shots[index];
    const k = Math.min(r.width / sh.w, r.height / sh.h, 1);
    return { r, w: sh.w * k, h: sh.h * k };
  };
  function bound() {
    const { r, w, h } = fit();
    const mx = Math.max(0, (w * s - r.width) / 2), my = Math.max(0, (h * s - r.height) / 2);
    tx = clamp(tx, -mx, mx); ty = clamp(ty, -my, my);
  }
  function paint(animate = false) {
    bound();
    img.style.transition = animate && motionOK() ? 'transform .35s cubic-bezier(.16,1,.3,1)' : 'none';
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    stage.classList.toggle('is-zoomed', s > 1.01);
  }
  function show(i: number) {
    index = (i + shots.length) % shots.length;
    const sh = shots[index];
    img.src = sh.src; img.alt = sh.alt;
    img.style.aspectRatio = `${sh.w} / ${sh.h}`;
    img.style.maxInlineSize = `min(100%, ${sh.w}px)`;
    img.style.maxBlockSize = `min(100%, ${sh.h}px)`;
    s = 1; tx = ty = 0; paint();
    count.textContent = `${index + 1} / ${shots.length}`;
  }
  function zoomAt(ns: number, cx: number, cy: number, animate = true) {
    const { r } = fit();
    ns = clamp(ns, 1, 4);
    // Keep the point under the cursor/fingers fixed while scaling.
    const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    tx = px - (px - tx) * (ns / s); ty = py - (py - ty) * (ns / s);
    s = ns; paint(animate);
  }
  function open(i: number, from?: HTMLElement) {
    opener = from ?? null;
    dlg.showModal();
    document.documentElement.classList.add('qs-open');
    show(i);
    if (motionOK()) dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  }
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('qs-open'); opener?.focus(); });

  // Pointers: one = pan (zoomed) or swipe (not zoomed); two = pinch.
  const pts = new Map<number, { x: number; y: number }>();
  let start = { d: 0, s: 1, x: 0, y: 0, tx: 0, ty: 0 }, swipeX = 0, lastTap = 0;
  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      start = { d: Math.hypot(a.x - b.x, a.y - b.y), s, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tx, ty };
    } else {
      start = { d: 0, s, x: e.clientX, y: e.clientY, tx, ty }; swipeX = 0;
      const now = performance.now();
      if (now - lastTap < 300) { zoomAt(s > 1.01 ? 1 : 2.5, e.clientX, e.clientY); if (s === 1) { tx = ty = 0; paint(true); } }
      lastTap = now;
    }
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      s = start.s; tx = start.tx; ty = start.ty;
      zoomAt(start.s * (d / start.d), (a.x + b.x) / 2, (a.y + b.y) / 2, false);
    } else if (s > 1.01) {
      tx = start.tx + (e.clientX - start.x); ty = start.ty + (e.clientY - start.y); paint();
    } else {
      swipeX = e.clientX - start.x;
      img.style.transition = 'none';
      img.style.transform = `translateX(${swipeX}px)`;
    }
  });
  const end = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (pts.size === 0 && s <= 1.01) {
      const dir = isRTL() ? -1 : 1;
      if (Math.abs(swipeX) > 70 && shots.length > 1) show(index + (swipeX < 0 ? dir : -dir));
      else { tx = ty = 0; paint(true); }
      swipeX = 0;
    }
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX, e.clientY, false); }, { passive: false });
  const center = () => { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const; };
  dlg.querySelector('[data-zv-in]')!.addEventListener('click', () => zoomAt(s * 1.5, ...center()));
  dlg.querySelector('[data-zv-out]')!.addEventListener('click', () => zoomAt(s / 1.5, ...center()));
  dlg.querySelector('[data-zv-close]')!.addEventListener('click', () => dlg.close());
  // "Next" follows reading direction: in Arabic it sits on the left.
  dlg.querySelector('[data-zv-next]')!.addEventListener('click', () => show(index + 1));
  dlg.querySelector('[data-zv-prev]')!.addEventListener('click', () => show(index - 1));
  dlg.addEventListener('keydown', e => {
    const fwd = isRTL() ? 'ArrowLeft' : 'ArrowRight', back = isRTL() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) show(index + 1);
    else if (e.key === back) show(index - 1);
    else if (e.key === '+' || e.key === '=') zoomAt(s * 1.5, ...center());
    else if (e.key === '-') zoomAt(s / 1.5, ...center());
  });
  addEventListener('resize', () => dlg.open && paint());

  // Open from the gallery: a click/tap on the main photo (not a drag), or the zoom button.
  let down = { x: 0, y: 0 };
  gallery.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  gallery.addEventListener('click', e => {
    const t = e.target as Element;
    const btn = t.closest<HTMLElement>('[data-zoom-open]');
    const slide = t.closest<HTMLElement>('[data-g-slide]');
    if (!btn && (!slide || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6)) return;
    const cur = Number(gallery.querySelector('[data-g-count]')?.textContent?.split('/')[0] ?? 1) - 1;
    open(Math.max(0, cur), (btn ?? slide)!);
  });
}
