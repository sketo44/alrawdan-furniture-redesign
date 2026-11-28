// Hero ornament drawn from the Al-Rawdan mark: the white doorway (arch) is framed by an outline arch
// that breaks at its apex, and the red diamond sits in that break — the same composition as the logo.
// Geometry is measured from the stage and the copy block, so on short phones the doorway shrinks to the
// space left under the buttons instead of colliding with them.

export type Arch = { w: number; h: number; aw: number; ah: number; r: number; top: number; cx: number };
export const ECHO = 16; // gap between the doorway and its outline, px
const CLEAR = 30; // space kept between the buttons and the diamond, px

export function archGeom(stage: HTMLElement): Arch {
  const w = stage.clientWidth, h = stage.clientHeight, m = w < 760;
  let aw = m ? w * 0.74 : Math.min(470, Math.max(250, w * 0.3));
  let ah = m ? h * 0.4 : Math.min(h * 0.4, 440);
  const copy = stage.parentElement?.querySelector<HTMLElement>('.hero__copy');
  if (copy) {
    const room = h - (copy.offsetTop + copy.offsetHeight) - ECHO - 8 - CLEAR;
    if (room < ah) {
      ah = Math.max(room, h * 0.24);
      aw = Math.min(aw, Math.max(ah * 1.15, w * 0.56)); // keep a doorway proportion
    }
  }
  return { w, h, aw, ah, r: aw / 2, top: h - ah, cx: w / 2 };
}

export function archClip(a: Arch) {
  const side = (a.w - a.aw) / 2;
  return `inset(${a.top}px ${side}px 0px ${side}px round ${a.r}px ${a.r}px 0px 0px)`;
}

export function drawHeroLines(hero: HTMLElement) {
  const stage = hero.querySelector<HTMLElement>('[data-hero-stage]')!;
  const svg = hero.querySelector<SVGSVGElement>('[data-hero-echo]')!;
  const diamond = hero.querySelector<HTMLElement>('.hero__diamond')!;
  const paint = () => {
    const a = archGeom(stage);
    const R = a.r + ECHO, cy = a.top + a.r, g = 15;
    const ay = cy - Math.sqrt(R * R - g * g);
    svg.setAttribute('viewBox', `0 0 ${a.w} ${a.h}`);
    svg.querySelector('[data-left]')!.setAttribute('d', `M${a.cx - R} ${a.h}V${cy}A${R} ${R} 0 0 1 ${a.cx - g} ${ay}`);
    svg.querySelector('[data-right]')!.setAttribute('d', `M${a.cx + R} ${a.h}V${cy}A${R} ${R} 0 0 0 ${a.cx + g} ${ay}`);
    hero.style.setProperty('--ah', `${a.ah}px`);
    hero.style.setProperty('--aw', `${a.aw}px`);
    diamond.style.bottom = 'auto';
    diamond.style.top = `${cy - R - 7}px`;
    // With scroll animation on, GSAP owns the clip; otherwise keep the CSS fallback in step with the outline.
    if (!document.documentElement.classList.contains('has-scrub')) stage.style.clipPath = archClip(a);
  };
  paint();
  new ResizeObserver(paint).observe(stage);
  document.fonts?.ready.then(paint);
}
