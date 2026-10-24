import type { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useEffect, useRef } from "react";

export interface ScrollRequest {
  /** 0-based source line; the fraction scrolls into the line's height. */
  line: number;
  id: number;
}

interface Props {
  state: EditorState;
  onState: (s: EditorState) => void;
  onCursor: (line: number, col: number) => void;
  scrollTop: number;
  /** topLine is the 0-based, fractional source line at the top of the viewport. */
  onScroll: (top: number, topLine: number) => void;
  scrollRequest?: ScrollRequest;
}

function reportCursor(view: EditorView, onCursor: Props["onCursor"]) {
  const head = view.state.selection.main.head;
  const line = view.state.doc.lineAt(head);
  onCursor(line.number, head - line.from + 1);
}

function topLineOf(view: EditorView): number {
  const top = view.scrollDOM.scrollTop;
  const block = view.lineBlockAtHeight(top);
  const index = view.state.doc.lineAt(block.from).number - 1;
  const frac = block.height > 0 ? Math.min(1, Math.max(0, (top - block.top) / block.height)) : 0;
  return index + frac;
}

/** One EditorView for the whole app; switching tabs swaps its state. */
export function Editor({ state, onState, onCursor, scrollTop, onScroll, scrollRequest }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const cb = useRef({ onState, onCursor, onScroll });
  cb.current = { onState, onCursor, onScroll };
  const ignoreScroll = useRef(false);

  useEffect(() => {
    const v = new EditorView({
      state,
      parent: host.current!,
      dispatchTransactions(trs, v) {
        v.update(trs);
        cb.current.onState(v.state);
        if (trs.some((tr) => tr.selection || tr.docChanged)) reportCursor(v, cb.current.onCursor);
      },
    });
    const onScrollEvt = () => {
      if (ignoreScroll.current) {
        ignoreScroll.current = false;
        return;
      }
      cb.current.onScroll(v.scrollDOM.scrollTop, topLineOf(v));
    };
    v.scrollDOM.addEventListener("scroll", onScrollEvt);
    view.current = v;
    reportCursor(v, cb.current.onCursor);
    v.focus();
    return () => {
      v.scrollDOM.removeEventListener("scroll", onScrollEvt);
      v.destroy();
      view.current = null;
    };
    // The view is created once; later states arrive through setState below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (!v || v.state === state) return;
    v.setState(state);
    reportCursor(v, cb.current.onCursor);
    requestAnimationFrame(() => {
      ignoreScroll.current = true;
      v.scrollDOM.scrollTop = scrollTop;
    });
    v.focus();
    // scrollTop is only applied when the document (tab) changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    const v = view.current;
    if (!v || !scrollRequest) return;
    const doc = v.state.doc;
    const n = Math.min(doc.lines, Math.max(1, Math.floor(scrollRequest.line) + 1));
    const block = v.lineBlockAt(doc.line(n).from);
    ignoreScroll.current = true;
    v.scrollDOM.scrollTop = block.top + (scrollRequest.line % 1) * block.height;
  }, [scrollRequest]);

  return <div className="editor-host" ref={host} />;
}
