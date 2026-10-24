import { useEffect, useLayoutEffect, useRef } from "react";
import type { ScrollRequest } from "../editor/Editor";
import { openExternal, toAssetUrl } from "../files/fileApi";
import { useUi } from "../ui/uiStore";
import { renderMermaidBlocks } from "./mermaid";
import { renderMarkdown } from "./render";
import { lineToOffset, offsetToLine, type Anchor } from "./scrollSync";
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

function collectAnchors(scroller: HTMLElement): Anchor[] {
  const base = scroller.getBoundingClientRect().top - scroller.scrollTop;
  const out: Anchor[] = [];
  for (const el of scroller.querySelectorAll<HTMLElement>("[data-line]")) {
    const line = Number(el.dataset.line);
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
  const ignoreScroll = useRef(false);
  const lastKey = useRef(docKey);
  const latest = useRef({ text, baseDir, theme });
  latest.current = { text, baseDir, theme };

  const paint = () => {
    const { text, baseDir, theme } = latest.current;
    if (!doc.current) return;
    doc.current.innerHTML = renderMarkdown(text, { baseDir, toAssetUrl });
    void renderMermaidBlocks(doc.current, theme);
  };

  // First paint and document switches are immediate; edits wait for a 120ms pause.
  useLayoutEffect(() => {
    if (lastKey.current !== docKey || !doc.current?.hasChildNodes()) {
      lastKey.current = docKey;
      paint();
      return;
    }
    const t = setTimeout(paint, DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, baseDir, docKey]);

  useEffect(() => {
    if (doc.current) void renderMermaidBlocks(doc.current, theme);
  }, [theme]);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !scrollRequest || !syncScroll) return;
    ignoreScroll.current = true;
    el.scrollTop = lineToOffset(collectAnchors(el), scrollRequest.line);
  }, [scrollRequest, syncScroll]);

  const onScroll = () => {
    if (ignoreScroll.current) {
      ignoreScroll.current = false;
      return;
    }
    const el = scroller.current;
    if (el && syncScroll) onTopLine(offsetToLine(collectAnchors(el), el.scrollTop));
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

  return (
    <div className="preview-scroll" ref={scroller} onScroll={onScroll} onClick={onClick}>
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
