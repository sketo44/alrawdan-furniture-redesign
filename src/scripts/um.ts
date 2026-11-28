// Typed facade over the vendored UI Moments helpers (MIT).
import * as um from './vendor/ui-moments';

export type Spring = { readonly value: number[]; set(v: number[]): void; to(v: number[], velocity?: number[]): void; stop(): void };
type DragOpts = {
  start?: (e: PointerEvent) => boolean | void;
  move?: (e: PointerEvent) => void;
  end?: (e: PointerEvent, info: { released: boolean; vx: number; vy: number }) => void;
  horizontal?: boolean;
  native?: boolean;
};
export const bindDrag = um.bindDrag as unknown as (el: HTMLElement, o: DragOpts) => void;
export const springValue = um.springValue as unknown as (initial: number[], paint: (v: number[]) => void, motion: () => boolean) => Spring;
export const rubberBand = um.rubberBand as unknown as (v: number, min: number, max: number, limit?: number) => number;
