/** A rendered block: its first source line (0-based) and its offset inside the preview scroller. */
export interface Anchor {
  line: number;
  top: number;
}

// Both functions expect anchors sorted by line with non-decreasing tops,
// and interpolate linearly between neighbours.

export function lineToOffset(anchors: Anchor[], line: number): number {
  if (!anchors.length) return 0;
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (line <= first.line) return first.top;
  if (line >= last.line) return last.top;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (line >= a.line && line < b.line) return a.top + ((line - a.line) / (b.line - a.line)) * (b.top - a.top);
  }
  return last.top;
}

export function offsetToLine(anchors: Anchor[], top: number): number {
  if (!anchors.length) return 0;
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (top <= first.top) return first.line;
  if (top >= last.top) return last.line;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (top >= a.top && top < b.top) return a.line + ((top - a.top) / (b.top - a.top)) * (b.line - a.line);
  }
  return last.line;
}
