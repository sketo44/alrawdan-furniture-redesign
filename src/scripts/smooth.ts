// Smooth (inertial) scrolling with Lenis — only for mouse/trackpad users who allow motion.
// Touch devices keep native scrolling. Synced with GSAP ScrollTrigger when it is present,
// paused while a modal dialog (search, image viewer) is open.
import Lenis from 'lenis';

export function mountSmooth() {
  const lenis = new Lenis({ duration: 1.05, easing: t => 1 - Math.pow(1 - t, 3), smoothWheel: true, syncTouch: false, prevent: node => !!node.closest('dialog, [data-lenis-prevent], .qs__results, .ftabs') });
  let raf = 0;
  const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  // Let ScrollTrigger read Lenis's position each frame (no-op on pages without GSAP).
  import('gsap/ScrollTrigger').then(({ ScrollTrigger }) => lenis.on('scroll', ScrollTrigger.update)).catch(() => {});
  // Pause while a modal is open; resume when it closes.
  new MutationObserver(() => (document.documentElement.classList.contains('qs-open') ? lenis.stop() : lenis.start()))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // In-page anchors scroll smoothly too.
  document.addEventListener('click', e => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const target = document.querySelector(a.getAttribute('href')!);
    if (target) { e.preventDefault(); lenis.scrollTo(target as HTMLElement, { offset: -90 }); }
  });
  addEventListener('pagehide', () => cancelAnimationFrame(raf));
  return lenis;
}
