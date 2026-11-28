// GSAP layer: text reveals (SplitText) and the cinematic hero scroll (ScrollTrigger).
// Loaded only when motion is allowed and the page has something to animate.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { $, $$ } from './env';
import { archGeom, archClip } from './hero-lines';

gsap.registerPlugin(ScrollTrigger, SplitText);

export async function mountMotion() {
  await document.fonts.ready; // split after webfonts so line breaks are final

  for (const el of $$('[data-split]')) {
    const inHero = !!el.closest('[data-hero]');
    // Words only (never characters) so Arabic letters keep their joined forms.
    SplitText.create(el, {
      type: 'lines,words', mask: 'lines', linesClass: 'split-line', wordsClass: 'split-word', autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 115, duration: inHero ? 1.25 : 1.05, ease: 'expo.out', stagger: inHero ? 0.08 : 0.035, delay: inHero ? 0.15 : 0,
          scrollTrigger: inHero ? undefined : { trigger: el, start: 'top 88%', once: true },
        });
      },
    });
  }

  const hero = $('[data-hero]');
  if (hero) mountHero(hero);

  for (const el of $$('[data-count]')) {
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', snap: { v: 1 }, onUpdate: () => { el.textContent = String(o.v); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  }
}

function mountHero(hero: HTMLElement) {
  document.documentElement.classList.add('has-scrub');
  const stage = $('[data-hero-stage]', hero);
  const copy = $('.hero__copy', hero);
  const items = $$('[data-hero-item]', hero);
  const caps = items.map(i => $('.hero__cap', i));
  const media = items.map(i => $('.media', i));
  const diamond = $('.hero__diamond', hero);
  const scroll = $('.hero__scroll', hero);

  const echo = $('[data-hero-echo]', hero);
  const ribbon = $('.hero__ribbon', hero);
  const arch = () => archClip(archGeom(stage));
  // How far the apex travels while the doorway opens to full screen.
  const rise = () => -archGeom(stage).top;

  gsap.from([stage, echo, diamond], { y: () => stage.clientHeight * 0.18, duration: 1.4, ease: 'expo.out', delay: .1 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
  });
  tl.to(copy, { yPercent: -18, autoAlpha: 0, duration: 0.24 }, 0)
    .to(scroll, { autoAlpha: 0, duration: 0.1 }, 0)
    // The diamond and the outline arch ride up with the apex instead of being overtaken by it.
    .to([diamond, echo], { y: rise, duration: 0.34, ease: 'power2.inOut' }, 0.02)
    .to(echo, { autoAlpha: 0, duration: 0.12 }, 0.04)
    .to(ribbon, { autoAlpha: 0, duration: 0.14 }, 0.02)
    .to(diamond, { autoAlpha: 0, duration: 0.08 }, 0.26)
    .fromTo(stage, { clipPath: arch }, { clipPath: 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)', duration: 0.34, ease: 'power2.inOut', immediateRender: true }, 0.02)
    .to(media, { scale: 1.32, yPercent: -10, duration: 0.34, ease: 'power2.inOut' }, 0.02)
    .to(caps[0], { autoAlpha: 1, duration: 0.06 }, 0.3);
  // Sequential hand-off (out, then in) so two cut-out photos never ghost over each other.
  const seg = 0.56 / items.length;
  const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
  for (let i = 1; i < items.length; i++) {
    const at = 0.34 + seg * i;
    tl.to(items[i - 1], { autoAlpha: 0, duration: 0.035, ease: 'power1.in' }, at)
      .to(media[i - 1], { xPercent: -5 * dir, duration: 0.035, ease: 'power1.in' }, at)
      .fromTo(items[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04, ease: 'power1.out', immediateRender: false }, at + 0.035)
      .fromTo(media[i], { xPercent: 5 * dir }, { xPercent: 0, duration: 0.06, ease: 'power2.out', immediateRender: false }, at + 0.035)
      .set(caps[i], { autoAlpha: 1 }, at + 0.035);
  }
  tl.to({}, { duration: 0.12 });
}
