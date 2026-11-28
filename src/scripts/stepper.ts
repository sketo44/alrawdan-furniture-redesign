// Odometer quantity stepper — adapted from UI Moments "Odometer Stepper" (MIT, guanmo-ai/ui-moments).
// Changes: reusable for many instances, range 1–99, dispatches a 'change' event, localized labels.
import { bindDrag } from './um';
import { motionOK, clamp } from './env';

export function mountStepper(root: HTMLElement, onChange?: (v: number) => void) {
  const reels = root.querySelector<HTMLElement>('.reels')!;
  const [minus, plus] = Array.from(root.querySelectorAll<HTMLButtonElement>('.step'));
  const min = Number(reels.getAttribute('aria-valuemin') || 1), max = Number(reels.getAttribute('aria-valuemax') || 99);
  let value = clamp(Number(reels.getAttribute('aria-valuenow') || 1), min, max);
  let repeat = 0, repeatDelay = 0; let nudge: Animation | undefined;

  const columns = Array.from(reels.querySelectorAll<HTMLElement>('.reel')).map(reel => {
    const strip = reel.querySelector<HTMLElement>('.strip')!;
    strip.replaceChildren(...Array.from({ length: 11 }, (_, i) => { const s = document.createElement('span'); s.textContent = String(i % 10); return s; }));
    return { reel, strip, digit: 0, position: 0, motion: null as Animation | null };
  });
  const line = () => columns[0].reel.offsetHeight || 30;
  const offset = (p: number) => `translateY(${-p * line()}px)`;

  function roll(c: (typeof columns)[number], digit: number, rising: boolean) {
    let from = new DOMMatrixReadOnly(getComputedStyle(c.strip).transform).m42;
    c.motion?.cancel();
    if (c.position === 10) { c.position = 0; from += 10 * line(); }
    let target = digit;
    if (rising && digit < c.digit) target = 10;
    if (!rising && digit > c.digit) from = -10 * line();
    c.strip.style.transform = offset(target);
    c.position = target; c.digit = digit;
    const settle = () => { if (c.position !== 10) return; c.strip.style.transform = offset(0); c.position = 0; };
    if (!motionOK() || Math.abs(from + target * line()) < .5) return settle();
    c.motion = c.strip.animate([{ transform: `translateY(${from}px)` }, { transform: offset(target) }], { duration: 420, easing: 'cubic-bezier(.25,1.35,.45,1)' });
    c.motion.onfinish = settle;
  }
  function render(rising = true, emit = true) {
    const digits = String(value).padStart(2, '0').split('').map(Number);
    columns.forEach((c, i) => roll(c, digits[i], rising));
    columns[0].reel.toggleAttribute('data-zero', digits[0] === 0);
    reels.setAttribute('aria-valuenow', String(value));
    reels.setAttribute('aria-valuetext', String(value));
    minus.setAttribute('aria-disabled', String(value === min));
    plus.setAttribute('aria-disabled', String(value === max));
    if (emit) { onChange?.(value); root.dispatchEvent(new CustomEvent('qty', { detail: value })); }
  }
  function change(delta: number) {
    const next = clamp(value + delta, min, max);
    if (next === value) {
      stop(); nudge?.cancel();
      if (motionOK()) { const x = delta > 0 ? 4 : -4; nudge = reels.animate([{ translate: '0 0' }, { translate: `${x}px 0` }, { translate: `${-x / 2}px 0` }, { translate: '0 0' }], { duration: 300, easing: 'ease-out' }); }
      return;
    }
    value = next; render(delta > 0);
  }
  function stop() { clearTimeout(repeatDelay); clearTimeout(repeat); for (const b of [minus, plus]) delete b.dataset.pressing; }
  for (const b of [minus, plus]) {
    const delta = Number(b.dataset.step);
    bindDrag(b, {
      start() {
        b.dataset.pressing = ''; change(delta);
        let interval = 140;
        const tick = () => { change(delta); interval = Math.max(45, interval * .86); repeat = window.setTimeout(tick, interval); };
        repeatDelay = window.setTimeout(tick, 420);
      }, end: stop,
    });
    b.addEventListener('click', e => { if (e.detail === 0) change(delta); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  reels.addEventListener('keydown', e => {
    const delta = ({ ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 } as Record<string, number>)[e.key];
    if (e.key === 'Home') { e.preventDefault(); value = min; render(false); return; }
    if (e.key === 'End') { e.preventDefault(); value = max; render(true); return; }
    if (delta === undefined) return;
    e.preventDefault(); change(delta);
  });
  const init = String(value).padStart(2, '0').split('').map(Number);
  columns.forEach((c, i) => { c.digit = c.position = init[i]; c.strip.style.transform = offset(init[i]); });
  render(true, false);
  return { get value() { return value; }, set(v: number) { value = clamp(v, min, max); render(true, false); } };
}

export function stepperHTML(value: number, label: string, dec: string, inc: string) {
  return `<div class="stepper" data-stepper>
    <button class="step" type="button" data-step="-1" aria-label="${dec}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9"/></svg></button>
    <div class="reels" role="spinbutton" tabindex="0" aria-label="${label}" aria-valuemin="1" aria-valuemax="99" aria-valuenow="${value}">
      <span class="reel" aria-hidden="true"><span class="strip"></span></span><span class="reel" aria-hidden="true"><span class="strip"></span></span>
    </div>
    <button class="step" type="button" data-step="1" aria-label="${inc}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9"/></svg></button>
  </div>`;
}
