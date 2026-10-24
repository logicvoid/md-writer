import MarkdownIt from "markdown-it";
import { wrapBareImagePaths } from "./render";

// Block-level rendering: the preview is a list of top-level blocks, each its own
// element keyed by its source. An edit re-renders (and re-sanitizes) only the blocks
// whose text changed; everything else, rendered diagrams included, is reused.

export interface Block {
  /** 0-based line of the block's first line in the whole document. */
  start: number;
  src: string;
  /** Identity for reuse: source text plus everything outside it that affects its HTML. */
  key: string;
}

// Block structure only: no inline parsing, so splitting a large document stays cheap.
const splitter = new MarkdownIt({ html: true });
splitter.core.ruler.disable(["inline", "linkify", "replacements", "smartquotes", "text_join"], true);

type Env = Parameters<typeof splitter.parse>[1];

export interface SplitResult {
  blocks: Block[];
  /** markdown-it env holding the document's link reference definitions. */
  env: Env;
}

export function splitBlocks(source: string, keyPrefix = ""): SplitResult {
  const text = wrapBareImagePaths(source);
  const env: Env = {};
  const tokens = splitter.parse(text, env);
  const lines = text.split("\n");
  const refs = env.references && Object.keys(env.references).length ? JSON.stringify(env.references) : "";
  const prefix = `${keyPrefix}\u0000${refs}\u0000`;
  const blocks: Block[] = [];
  for (const tok of tokens) {
    if (tok.level !== 0 || tok.nesting === -1 || !tok.map) continue;
    const [start, end] = tok.map;
    // Lists and quotes can end on a blank line; it is not part of the block's text.
    let last = end;
    while (last > start + 1 && lines[last - 1].trim() === "") last--;
    const src = lines.slice(start, last).join("\n");
    blocks.push({ start, src, key: prefix + src });
  }
  return { blocks, env };
}

const keyOf = new WeakMap<Element, string>();

export interface PatchOptions {
  /** Checked between blocks; true drops the patch without touching the DOM. */
  shouldAbort: () => boolean;
  /** Rendering time allowed before yielding to the event loop. */
  budgetMs?: number;
  yieldFn?: () => Promise<void>;
}

export interface PatchResult {
  rendered: number;
  reused: number;
  completed: boolean;
}

// A message-channel hop yields to input and rendering without setTimeout's 4ms clamp.
const channel = typeof MessageChannel === "undefined" ? null : new MessageChannel();
const waiting: (() => void)[] = [];
if (channel) channel.port1.onmessage = () => waiting.shift()?.();
const yieldToEventLoop = () =>
  new Promise<void>((resolve) => {
    if (!channel) return void setTimeout(resolve, 0);
    waiting.push(resolve);
    channel.port2.postMessage(null);
  });

/**
 * Brings root's children in line with `blocks`. New blocks are rendered in time slices
 * (input stays responsive on huge documents); the DOM is only changed at the end, in
 * one synchronous pass, so an aborted patch leaves the previous preview intact.
 */
export async function patchBlocks(
  root: HTMLElement,
  blocks: Block[],
  render: (b: Block) => string,
  { shouldAbort, budgetMs = 12, yieldFn = yieldToEventLoop }: PatchOptions,
): Promise<PatchResult> {
  const pool = new Map<string, HTMLElement[]>();
  for (const el of root.children) {
    const key = keyOf.get(el);
    if (key === undefined) continue;
    const list = pool.get(key);
    if (list) list.push(el as HTMLElement);
    else pool.set(key, [el as HTMLElement]);
  }

  const desired: HTMLElement[] = [];
  const madeNow = new Map<string, HTMLElement>();
  let rendered = 0;
  let reused = 0;
  // Only rendering counts against the slice: reusing elements is cheap, and every
  // yield lets the browser run queued layout, which would delay small edits.
  let renderSpent = 0;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    let el = pool.get(b.key)?.shift();
    if (el) {
      reused++;
    } else {
      const twin = madeNow.get(b.key);
      if (twin) {
        el = twin.cloneNode(true) as HTMLElement;
      } else {
        el = document.createElement("div");
        el.className = "blk";
        const t0 = performance.now();
        el.innerHTML = render(b);
        renderSpent += performance.now() - t0;
        rendered++;
      }
      keyOf.set(el, b.key);
      madeNow.set(b.key, el);
    }
    const start = String(b.start);
    if (el.dataset.start !== start) el.dataset.start = start;
    desired.push(el);

    // Yield only when work remains; small documents therefore patch synchronously.
    if (i < blocks.length - 1 && renderSpent > budgetMs) {
      await yieldFn();
      if (shouldAbort()) return { rendered, reused, completed: false };
      renderSpent = 0;
    }
  }
  if (shouldAbort()) return { rendered, reused, completed: false };

  // Commit: drop stale elements as the cursor reaches them, insert what is new or
  // out of place, so a single replaced block costs one removal and one insertion.
  const keep = new Set<Node>(desired);
  const dropStale = (node: ChildNode | null) => {
    while (node && !keep.has(node)) {
      const next: ChildNode | null = node.nextSibling;
      node.remove();
      node = next;
    }
    return node;
  };
  let cursor = dropStale(root.firstChild);
  for (const el of desired) {
    if (el === cursor) cursor = dropStale(cursor.nextSibling);
    else root.insertBefore(el, cursor);
  }
  while (cursor) {
    const next: ChildNode | null = cursor.nextSibling;
    cursor.remove();
    cursor = next;
  }
  return { rendered, reused, completed: true };
}

/** Heading ids are unique per block; number repeats across the whole document ("a", "a-2"). */
export function dedupeHeadingIds(root: HTMLElement): void {
  const seen = new Map<string, number>();
  for (const h of root.querySelectorAll<HTMLElement>("[data-slug]")) {
    const base = h.dataset.slug!;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    const id = n === 1 ? base : `${base}-${n}`;
    if (h.id !== id) h.id = id;
  }
}
