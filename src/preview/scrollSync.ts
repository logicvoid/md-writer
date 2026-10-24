/** A rendered block: its first source line (0-based) and its offset inside the preview scroller. */
export interface Anchor {
  line: number;
  top: number;
}

// Both functions expect anchors sorted by line with non-decreasing tops, and
// interpolate linearly between the two neighbours found by binary search.

/** Index of the last anchor whose key is <= value (anchors[0] is assumed <= value). */
function lastAtOrBelow(anchors: Anchor[], value: number, key: keyof Anchor): number {
  let lo = 0;
  let hi = anchors.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (anchors[mid][key] <= value) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function lineToOffset(anchors: Anchor[], line: number): number {
  if (!anchors.length) return 0;
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (line <= first.line) return first.top;
  if (line >= last.line) return last.top;
  const i = lastAtOrBelow(anchors, line, "line");
  const a = anchors[i];
  const b = anchors[i + 1];
  return a.top + ((line - a.line) / (b.line - a.line)) * (b.top - a.top);
}

export function offsetToLine(anchors: Anchor[], top: number): number {
  if (!anchors.length) return 0;
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (top <= first.top) return first.line;
  if (top >= last.top) return last.line;
  // With equal tops, take the last of the run so the segment ahead has height.
  const i = lastAtOrBelow(anchors, top, "top");
  const a = anchors[i];
  const b = anchors[i + 1];
  return a.line + ((top - a.top) / (b.top - a.top)) * (b.line - a.line);
}

const USER_WINDOW_MS = 1000;
const PROGRAMMATIC_MS = 100;

/**
 * Decides which scroll events of one pane should drive the other pane: only those that
 * follow the user's own wheel/pointer/key input there, and not our own writes.
 * Layout shifts (images, diagrams, editor re-measuring) therefore never echo back.
 */
export function createScrollGuard() {
  let lastUser = -Infinity;
  let suppressUntil = -Infinity;
  let forced = false;
  return {
    markUser(now = performance.now()) {
      lastUser = now;
      suppressUntil = -Infinity;
    },
    markProgrammatic(now = performance.now()) {
      suppressUntil = now + PROGRAMMATIC_MS;
    },
    /** Lets the next scroll event through regardless, e.g. after restoring a tab's position. */
    forceNext() {
      forced = true;
    },
    shouldReport(now = performance.now()): boolean {
      if (forced) {
        forced = false;
        return true;
      }
      return now >= suppressUntil && now - lastUser <= USER_WINDOW_MS;
    },
  };
}

export type ScrollGuard = ReturnType<typeof createScrollGuard>;
