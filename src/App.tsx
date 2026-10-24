import { useEffect, useState } from "react";
import { StatusBar } from "./app/StatusBar";
import { TopBar } from "./app/TopBar";
import { Dialogs } from "./dialogs/Dialogs";
import sample from "./dev/sample.md?raw";
import { Editor, type ScrollRequest } from "./editor/Editor";
import { createEditorState } from "./editor/extensions";
import { Workspace } from "./layout/Workspace";
import { countWords } from "./lib/wordCount";
import { Preview, SyncScrollToggle } from "./preview/Preview";
import { loadSettings, saveSettings } from "./settings/settings";
import { registerShortcuts } from "./shortcuts";
import { subscribeUiPersistence, useUi } from "./ui/uiStore";

export default function App() {
  const [state, setState] = useState(() => createEditorState(sample));
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [previewReq, setPreviewReq] = useState<ScrollRequest>();
  const [editorReq, setEditorReq] = useState<ScrollRequest>();
  const syncScroll = useUi((s) => s.syncScroll);

  useEffect(() => {
    let off = () => {};
    let cancelled = false;
    void loadSettings().then((s) => {
      if (cancelled) return;
      useUi.getState().hydrate(s, window.matchMedia("(prefers-color-scheme: dark)").matches);
      off = subscribeUiPersistence((patch) => void saveSettings(patch));
    });
    return () => {
      cancelled = true;
      off();
    };
  }, []);

  useEffect(() => {
    const ui = useUi.getState;
    return registerShortcuts({
      "Ctrl+1": () => ui().setMode("split"),
      "Ctrl+2": () => ui().setMode("edit"),
      "Ctrl+3": () => ui().setMode("preview"),
      "Ctrl+Shift+L": () => ui().toggleTheme(),
    });
  }, []);

  return (
    <div className="app">
      <TopBar onOpen={() => {}} onSave={() => {}} recentSlot={null} />
      <Workspace
        tabBar={null}
        editor={
          <Editor
            state={state}
            onState={setState}
            onCursor={(line, col) => setCursor({ line, col })}
            scrollTop={0}
            onScroll={(_top, line) => syncScroll && setPreviewReq({ line, id: Date.now() })}
            scrollRequest={editorReq}
          />
        }
        preview={
          <Preview
            docKey="sample"
            text={state.doc.toString()}
            baseDir={null}
            scrollRequest={previewReq}
            onTopLine={(line) => setEditorReq({ line, id: Date.now() })}
          />
        }
        previewHeaderExtra={<SyncScrollToggle />}
      />
      <StatusBar
        dirty={false}
        line={cursor.line}
        col={cursor.col}
        words={countWords(state.doc.toString())}
        lineEnding="crlf"
      />
      <Dialogs />
    </div>
  );
}
