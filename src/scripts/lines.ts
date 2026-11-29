// Full-section line field built from the Al-Rawdan mark's rules: one even stroke weight, right-angle
// turns rounded at a fixed radius, and back-to-back turns that close into arches (like the pillars of the
// mark). Strands never cross, bleed off the edges, and flow around the hero doorway.
// In the hero, the logo's red diamond travels along one strand that starts at the doorway's apex.
import { archGeom, ECHO } from './hero-lines';
import { motionOK } from './env';

type P = { x: number; y: number };

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Polyline on the grid → path with every corner rounded at radius r. */
function toPath(pts: P[], r: number) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const ix = Math.sign(b.x - a.x), iy = Math.sign(b.y - a.y), ox = Math.sign(c.x - b.x), oy = Math.sign(c.y - b.y);
    if (ix === ox && iy === oy) continue;
    const cross = ix * oy - iy * ox;
    d += `L${b.x - ix * r} ${b.y - iy * r}A${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${b.x + ox * r} ${b.y + oy * r}`;
  }
  const z = pts[pts.length - 1];
  return d + `L${z.x} ${z.y}`;
}

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function build(svg: SVGSVGElement) {
  const host = svg.parentElement as HTMLElement;
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return null;
  const seed = Number(svg.dataset.seed || 7) + Math.round(w / 120);
  const rand = rng(seed);
  const cell = Math.max(34, Math.min(60, Math.round(w / 20)));
  const r = cell / 2;

  // Hero: align a grid column with the doorway's centre and keep the doorway (plus its outline) clear.
  const hero = svg.hasAttribute('data-hero-lines') ? archGeom(host.querySelector<HTMLElement>('[data-hero-stage]')!) : null;
  const ox = hero ? ((hero.cx % cell) + cell) % cell : (w % cell) / 2;
  const oy = (h % cell) / 2;
  const cols = Math.floor((w - ox) / cell) + 1, rows = Math.floor((h - oy) / cell) + 1;
  const pos = (i: number, j: number): P => ({ x: ox + i * cell, y: oy + j * cell });
  const used = new Uint8Array(cols * rows);
  const at = (i: number, j: number) => i >= 0 && j >= 0 && i < cols && j < rows;
  const free = (i: number, j: number) => at(i, j) && !used[j * cols + i];

  if (hero) {
    const R = hero.r + ECHO, cy = hero.top + hero.r, pad = cell * 0.6;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const p = pos(i, j);
      const inside = p.y >= cy ? Math.abs(p.x - hero.cx) <= R + pad : Math.hypot(p.x - hero.cx, p.y - cy) <= R + pad;
      if (inside) used[j * cols + i] = 1;
    }
  }
  // Keep text and buttons readable: strands flow around them rather than through them.
  const hostBox = host.getBoundingClientRect();
  const avoid = Array.from(host.querySelectorAll<HTMLElement>(svg.dataset.avoid || '.hero__copy > *, .hero__scroll'))
    .map(el => el.getBoundingClientRect())
    .filter(b => b.width && b.height)
    .map(b => ({ l: b.left - hostBox.left - cell * .45, r: b.right - hostBox.left + cell * .45, t: b.top - hostBox.top - cell * .45, b: b.bottom - hostBox.top + cell * .45 }));
  const textBlocked = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = pos(i, j);
    if (avoid.some(a => p.x >= a.l && p.x <= a.r && p.y >= a.t && p.y <= a.b)) { used[j * cols + i] = 1; textBlocked[j * cols + i] = 1; }
  }

  function walk(i: number, j: number, dir: number, maxLen: number, straightBias: number, forced = 0, bleed = true) {
    const pts: P[] = [pos(i, j)];
    const cells: number[] = [j * cols + i];
    used[j * cols + i] = 1;
    let run = 0;
    for (let n = 0; n < maxLen; n++) {
      const opts: number[] = [];
      const straight = dir, left = (dir + 3) % 4, right = (dir + 1) % 4;
      const turnNow = run >= 2 + Math.floor(rand() * 5);
      const order = n < forced ? [straight] : turnNow ? (rand() < .5 ? [left, right, straight] : [right, left, straight]) : rand() < straightBias ? [straight, left, right] : rand() < .5 ? [left, straight, right] : [right, straight, left];
      for (const d of order) {
        const ni = i + DIRS[d][0], nj = j + DIRS[d][1];
        if (!at(ni, nj)) { if (bleed && pts.length > 3) opts.push(d + 10); continue; } // may bleed off the edge
        if (free(ni, nj)) opts.push(d);
      }
      if (!opts.length) break;
      const d = opts[0];
      if (d >= 10) { // leave the field: extend past the edge and stop
        const dd = d - 10, p = pos(i, j);
        pts.push({ x: p.x + DIRS[dd][0] * cell * 1.5, y: p.y + DIRS[dd][1] * cell * 1.5 });
        break;
      }
      run = d === dir ? run + 1 : 0;
      dir = d; i += DIRS[d][0]; j += DIRS[d][1];
      used[j * cols + i] = 1; cells.push(j * cols + i);
      pts.push(pos(i, j));
    }
    return { pts, cells };
  }

  const strands: string[] = [];
  let runner: string | null = null;
  let runnerStart: P | null = null;
  if (hero) {
    // The diamond's strand starts in the break at the top of the doorway outline and heads upward.
    const R = hero.r + ECHO, apexY = hero.top + hero.r - R;
    const ci = Math.round((hero.cx - ox) / cell);
    // First grid row at least one corner radius above the apex. If the buttons sit right above it, the
    // strand first slips sideways under them (whatever blocks that row) until the way up is open.
    const cj = Math.floor((apexY - r - oy) / cell);
    if (at(ci, cj)) {
      const pre: P[] = [{ x: hero.cx, y: apexY }];
      const side = rand() < .5 ? 1 : -1;
      let i = ci;
      used[cj * cols + i] = 1;
      while (at(i + side, cj) && !free(i, cj - 1) && !(free(i + side, cj) && free(i + side, cj - 1))) {
        pre.push(pos(i, cj)); i += side; used[cj * cols + i] = 1;
      }
      if (at(i + side, cj) && !free(i, cj - 1)) { pre.push(pos(i, cj)); i += side; }
      used[cj * cols + i] = 0;
      const s = walk(i, cj, free(i, cj - 1) ? 3 : side > 0 ? 0 : 2, 90, .5, free(i, cj - 1) ? 1 : 0, false); // the diamond stays on screen
      const pts = [...pre, ...s.pts];
      if (pts.length > 4) {
        runnerStart = pts[0];
        runner = toPath(pts, r);
      }
    }
  }
  const target = Math.floor(cols * rows * 0.5);
  let filled = 0;
  for (let tries = 0; tries < 900 && filled < target; tries++) {
    const edge = rand() < .45;
    let i = Math.floor(rand() * cols), j = Math.floor(rand() * rows), dir = Math.floor(rand() * 4);
    if (edge) { const s = Math.floor(rand() * 4); if (s === 0) { i = 0; dir = 0; } else if (s === 1) { i = cols - 1; dir = 2; } else if (s === 2) { j = 0; dir = 1; } else { j = rows - 1; dir = 3; } }
    if (!free(i, j)) continue;
    const s = walk(i, j, dir, 8 + Math.floor(rand() * 34), .55);
    if (s.pts.length < 5) { s.cells.forEach(c => (used[c] = 0)); continue; }
    filled += s.cells.length;
    strands.push(toPath(s.pts, r));
  }
  return { w, h, strands, runner, runnerStart };
}

const idle = (fn: () => void) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));
const afterLoad = (fn: () => void) => (document.readyState === 'complete' ? idle(fn) : addEventListener('load', () => idle(fn), { once: true }));

export function mountLines(svg: SVGSVGElement) {
  let raf = 0, visible = false, lastW = 0, lastH = 0, ready = false;
  let route: SVGPathElement | null = null;
  let runner: HTMLElement | null = null;
  let L = 0, t0 = 0;
  const host = svg.parentElement as HTMLElement;

  function render() {
    const g = build(svg);
    if (!g) return;
    lastW = g.w; lastH = g.h;
    svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
    // One string assignment: the whole field is a single paint.
    svg.innerHTML = `<g class="lines__field">${g.strands.map(d => `<path d="${d}"/>`).join('')}</g>` + (g.runner ? `<path class="lines__route" d="${g.runner}"/>` : '');
    svg.classList.add('is-drawn');
    route = svg.querySelector<SVGPathElement>('.lines__route');
    if (route) {
      runner ??= host.querySelector<HTMLElement>('[data-lines-runner]');
      if (!runner) {
        runner = document.createElement('span');
        runner.className = 'lines-runner';
        runner.setAttribute('aria-hidden', 'true');
        svg.after(runner);
      }
      L = route.getTotalLength();
      place(0);
      runner.classList.add('is-on');
      t0 = performance.now();
    }
  }

  const SPEED = 70, REST = 1800, TURN = 900;
  function place(s: number) {
    if (!route || !runner) return;
    const p = route.getPointAtLength(s);
    // `translate` (not `transform`) so the 45° `rotate` stays local to the diamond.
    runner.style.translate = `${p.x}px ${p.y}px`;
  }
  const ease = (x: number) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function tick(now: number) {
    raf = 0;
    if (!visible || !route) return;
    // Out along the strand, a short pause, back home to the doorway's apex, a longer pause.
    const leg = (L / SPEED) * 1000, cycle = 2 * leg + REST + TURN;
    let k = (now - t0) % cycle, s = 0;
    if (k < REST) s = 0;
    else if ((k -= REST) < leg) s = ease(k / leg) * L;
    else if ((k -= leg) < TURN) s = L;
    else s = (1 - ease((k - TURN) / leg)) * L;
    place(s);
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (!raf && ready && visible && motionOK() && route) raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  // Decorative: draw once the page has loaded and the browser is idle, so it never delays content.
  afterLoad(() => {
    render(); ready = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; visible ? start() : stop(); }).observe(svg);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden && visible; document.hidden ? stop() : start(); });
    let rt = 0;
    new ResizeObserver(() => {
      // Ignore small height changes from mobile browser toolbars; rebuild on real layout changes.
      if (Math.abs(host.clientWidth - lastW) < 24 && Math.abs(host.clientHeight - lastH) < 140) return;
      clearTimeout(rt); rt = window.setTimeout(() => { stop(); render(); start(); }, 200);
    }).observe(host);
  });
}
