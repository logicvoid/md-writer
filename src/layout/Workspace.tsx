import { useRef, type ReactNode } from "react";
import { useUi } from "../ui/uiStore";
import { Splitter } from "./Splitter";
import "./Workspace.css";

interface Props {
  tabBar: ReactNode;
  editor: ReactNode;
  preview: ReactNode;
  previewHeaderExtra: ReactNode;
}

export function Workspace({ tabBar, editor, preview, previewHeaderExtra }: Props) {
  const mode = useUi((s) => s.mode);
  const ratio = useUi((s) => s.splitRatio);
  const workRef = useRef<HTMLElement>(null);

  return (
    <main className={`work mode-${mode}`} data-testid="work" ref={workRef}>
      {mode !== "preview" && (
        <section
          className="pane ed"
          data-testid="editor-pane"
          style={mode === "split" ? { width: `${+(ratio * 100).toFixed(3)}%` } : undefined}
        >
          <div className="ph">{tabBar}</div>
          <div className="pane-body">{editor}</div>
        </section>
      )}
      {mode === "split" && <Splitter getContainer={() => workRef.current} />}
      {mode !== "edit" && (
        <section className="pane pv" data-testid="preview-pane">
          <div className="ph">
            {mode === "preview" ? tabBar : <span className="ph-title">預覽</span>}
            {mode === "split" && <span className="ph-extra">{previewHeaderExtra}</span>}
          </div>
          <div className="pane-body">{preview}</div>
        </section>
      )}
    </main>
  );
}
