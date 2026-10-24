export const MIN_RATIO = 0.2;
export const MAX_RATIO = 0.8;
/** Value restored by double-clicking the splitter. */
export const DEFAULT_RATIO = 0.5;

export function clampRatio(r: number): number {
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, r));
}

/** Left-pane share for a pointer at clientX inside a container starting at `left` with `width`. */
export function ratioFromPointer(clientX: number, left: number, width: number): number {
  if (width <= 0) return DEFAULT_RATIO;
  return clampRatio((clientX - left) / width);
}
