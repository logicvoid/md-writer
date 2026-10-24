// Windows-style path helpers for the renderer and tab matching. Output always uses "\".

function split(p: string): string[] {
  return p.split(/[\\/]+/).filter((s) => s.length > 0);
}

function resolveSegments(segs: string[]): string[] {
  const out: string[] = [];
  for (const s of segs) {
    if (s === ".") continue;
    if (s === "..") {
      // Never climb above the drive root.
      if (out.length > 1) out.pop();
      continue;
    }
    out.push(s);
  }
  return out;
}

function join(segs: string[]): string {
  return segs.length === 1 && /^[a-zA-Z]:$/.test(segs[0]) ? segs[0] + "\\" : segs.join("\\");
}

export function joinPath(dir: string, rel: string): string {
  return join(resolveSegments([...split(dir), ...split(rel)]));
}

/** Comparable form: resolved, backslashes, lower-case (Windows paths are case-insensitive). */
export function normalizePath(p: string): string {
  return join(resolveSegments(split(p))).toLowerCase();
}

export function basename(p: string): string {
  const segs = split(p);
  return segs[segs.length - 1] ?? "";
}

export function dirname(p: string): string {
  return join(split(p).slice(0, -1));
}
