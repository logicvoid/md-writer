import type { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useEffect, useRef } from "react";
import { createScrollGuard } from "../preview/scrollSync";
import { rememberScroll, restoreScroll } from "./scrollMemory";

export interface ScrollRequest {
  /** 0-based source line; the fraction scrolls into the line's height. */
  line: number;
  id: number;
}

interface Props {
  /** Identifies the document (tab). The view swaps state, and scroll position, when it changes. */
  docKey: string;
  state: EditorState;
  onState: (s: EditorState) => void;
  onCursor: (line: number, col: number) => void;
  /** topLine is the 0-based, fractional source line at the top of the viewport. */
  onScroll: (topLine: number) => void;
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
export function Editor({ docKey, state, onState, onCursor, onScroll, scrollRequest }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const cb = useRef({ onState, onCursor, onScroll });
  cb.current = { onState, onCursor, onScroll };
  const guard = useRef(createScrollGuard()).current;
  const currentKey = useRef(docKey);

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
    let frame = 0;
    let saveFrame = 0;
    const onScrollEvt = () => {
      // Remember the position while the view is attached; at unmount the DOM is already gone.
      cancelAnimationFrame(saveFrame);
      saveFrame = requestAnimationFrame(() => rememberScroll(currentKey.current, v));
      if (!guard.shouldReport()) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => cb.current.onScroll(topLineOf(v)));
    };
    const markUser = () => guard.markUser();
    v.scrollDOM.addEventListener("scroll", onScrollEvt);
    v.scrollDOM.addEventListener("wheel", markUser, { passive: true });
    v.scrollDOM.addEventListener("pointerdown", markUser);
    v.dom.addEventListener("keydown", markUser);
    view.current = v;
    // Coming back from preview-only mode: return to where this document was.
    if (restoreScroll(currentKey.current, v)) guard.forceNext();
    reportCursor(v, cb.current.onCursor);
    v.focus();
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(saveFrame);
      v.scrollDOM.removeEventListener("scroll", onScrollEvt);
      v.scrollDOM.removeEventListener("wheel", markUser);
      v.scrollDOM.removeEventListener("pointerdown", markUser);
      v.dom.removeEventListener("keydown", markUser);
      v.destroy();
      view.current = null;
    };
    // The view is created once; documents are swapped by the docKey effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (!v || currentKey.current === docKey) return;
    rememberScroll(currentKey.current, v);
    currentKey.current = docKey;
    v.setState(state);
    if (!restoreScroll(docKey, v)) v.scrollDOM.scrollTop = 0;
    // Let the preview follow the restored position once.
    guard.forceNext();
    reportCursor(v, cb.current.onCursor);
    v.focus();
    // Only a document switch swaps state; edits flow out through dispatchTransactions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey]);

  useEffect(() => {
    const v = view.current;
    if (!v || !scrollRequest) return;
    const doc = v.state.doc;
    const n = Math.min(doc.lines, Math.max(1, Math.floor(scrollRequest.line) + 1));
    const block = v.lineBlockAt(doc.line(n).from);
    guard.markProgrammatic();
    v.scrollDOM.scrollTop = block.top + (scrollRequest.line % 1) * block.height;
  }, [scrollRequest, guard]);

  return <div className="editor-host" ref={host} />;
}
