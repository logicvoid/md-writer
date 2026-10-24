import { useEffect, useLayoutEffect, useRef } from "react";
import type { ScrollRequest } from "../editor/Editor";
import { allowAssetFiles, openExternal, toAssetUrl } from "../files/fileApi";
import { useUi } from "../ui/uiStore";
import { renderMermaidBlocks } from "./mermaid";
import { dedupeHeadingIds, patchBlocks, splitBlocks } from "./blocks";
import { renderBlock } from "./render";
import { createScrollGuard, lineToOffset, offsetToLine, type Anchor } from "./scrollSync";
import "./Preview.css";

const DEBOUNCE_MS = 120;

interface Props {
  /** Changes when the user switches documents; the new one renders without waiting. */
  docKey?: string;
  text: string;
  baseDir: string | null;
  scrollRequest?: ScrollRequest;
  /** 0-based, fractional source line at the top of the preview, reported when the user scrolls. */
  onTopLine: (line: number) => void;
}

// Files already opened to the asset protocol in this session.
const allowedImages = new Set<string>();

/** Local images arrive without src; allow exactly those files, then point src at them. */
async function loadLocalImages(root: HTMLElement) {
  // Reused blocks already have their src; only new ones need work.
  const imgs = [...root.querySelectorAll<HTMLImageElement>("img[data-path]:not([src])")];
  const fresh = [...new Set(imgs.map((i) => i.dataset.path!))].filter((p) => !allowedImages.has(p));
  if (fresh.length) {
    try {
      await allowAssetFiles(fresh);
      fresh.forEach((p) => allowedImages.add(p));
    } catch {
      /* the images stay broken; the document itself still renders */
    }
  }
  for (const img of imgs) if (img.isConnected) img.src = toAssetUrl(img.dataset.path!);
}

function collectAnchors(scroller: HTMLElement): Anchor[] {
  const base = scroller.getBoundingClientRect().top - scroller.scrollTop;
  const out: Anchor[] = [];
  for (const el of scroller.querySelectorAll<HTMLElement>("[data-line]")) {
    // data-line is relative to its block; the block knows where it starts.
    const line = Number(el.dataset.line) + Number(el.closest<HTMLElement>(".blk")?.dataset.start ?? 0);
    const top = el.getBoundingClientRect().top - base;
    const prev = out[out.length - 1];
    // Keep the list monotonic; nested blocks can repeat or go backwards.
    if (prev && (line <= prev.line || top < prev.top)) continue;
    out.push({ line, top });
  }
  return out;
}

export function Preview({ docKey, text, baseDir, scrollRequest, onTopLine }: Props) {
  const theme = useUi((s) => s.theme);
  const syncScroll = useUi((s) => s.syncScroll);
  const scroller = useRef<HTMLDivElement>(null);
  const doc = useRef<HTMLElement>(null);
  const guard = useRef(createScrollGuard()).current;
  // Anchor positions are measured once and reused until layout changes.
  const anchors = useRef<Anchor[] | null>(null);
  const lastKey = useRef(docKey);
  const frame = useRef(0);
  const generation = useRef(0);
  const latest = useRef({ text, baseDir, theme, onTopLine });
  latest.current = { text, baseDir, theme, onTopLine };

  const invalidate = () => {
    anchors.current = null;
  };
  const getAnchors = () => (anchors.current ??= scroller.current ? collectAnchors(scroller.current) : []);

  // Only changed blocks are rendered; a newer paint cancels one still in progress.
  const paint = async () => {
    const { text, baseDir, theme } = latest.current;
    const root = doc.current;
    if (!root) return;
    const mine = ++generation.current;
    const { blocks, env } = splitBlocks(text, baseDir ?? "");
    const result = await patchBlocks(root, blocks, (b) => renderBlock(b.src, { baseDir, env }), {
      shouldAbort: () => generation.current !== mine,
    });
    if (!result.completed) return;
    dedupeHeadingIds(root);
    invalidate();
    void loadLocalImages(root);
    void renderMermaidBlocks(root, theme).then(invalidate, invalidate);
  };

  // First paint and document switches are immediate; edits wait for a 120ms pause.
  useLayoutEffect(() => {
    if (lastKey.current !== docKey || !doc.current?.hasChildNodes()) {
      lastKey.current = docKey;
      void paint();
      return;
    }
    const t = setTimeout(() => void paint(), DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, baseDir, docKey]);

  useEffect(() => {
    if (doc.current) void renderMermaidBlocks(doc.current, theme).then(invalidate, invalidate);
  }, [theme]);

  // Images finishing and pane resizes move blocks around.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.addEventListener("load", invalidate, true);
    const ro = new ResizeObserver(invalidate);
    ro.observe(el);
    return () => {
      el.removeEventListener("load", invalidate, true);
      ro.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !scrollRequest || !syncScroll) return;
    guard.markProgrammatic();
    el.scrollTop = lineToOffset(getAnchors(), scrollRequest.line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollRequest, syncScroll]);

  const onScroll = () => {
    if (!syncScroll || !guard.shouldReport()) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = scroller.current;
      if (el) latest.current.onTopLine(offsetToLine(getAnchors(), el.scrollTop));
    });
  };

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute("href") ?? "";
    if (href.startsWith("#")) {
      const target = doc.current?.querySelector(`[id="${CSS.escape(decodeURIComponent(href.slice(1)))}"]`);
      target?.scrollIntoView({ block: "start" });
    } else if (/^(https?:|mailto:)/i.test(href)) {
      void openExternal(a.href);
    }
  };

  const markUser = () => guard.markUser();
  return (
    <div
      className="preview-scroll"
      ref={scroller}
      onScroll={onScroll}
      onClick={onClick}
      onWheel={markUser}
      onPointerDown={markUser}
      onKeyDown={markUser}
    >
      <article className="doc" ref={doc} />
    </div>
  );
}

export function SyncScrollToggle() {
  const on = useUi((s) => s.syncScroll);
  const set = useUi((s) => s.setSyncScroll);
  return (
    <button
      className={on ? "sync on" : "sync"}
      role="switch"
      aria-checked={on}
      aria-label="同步捲動"
      title="捲動編輯區或預覽時，另一邊跟著捲到同一段"
      onClick={() => set(!on)}
    >
      <i aria-hidden="true" />
      同步捲動
    </button>
  );
}
