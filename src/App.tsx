import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "./app/EmptyState";
import { StatusBar } from "./app/StatusBar";
import { TopBar } from "./app/TopBar";
import { Dialogs } from "./dialogs/Dialogs";
import { Editor, type ScrollRequest } from "./editor/Editor";
import {
  closeTab,
  confirmCloseAll,
  newFile,
  openPaths,
  openWithDialog,
  save,
  saveAs,
  windowTitle,
} from "./files/fileActions";
import { useRecent } from "./files/recent";
import { RecentMenu } from "./files/RecentMenu";
import { Workspace } from "./layout/Workspace";
import { dirname } from "./lib/paths";
import { countWords } from "./lib/wordCount";
import { inTauri } from "./platform";
import { Preview, SyncScrollToggle } from "./preview/Preview";
import { loadSettings, saveSettings } from "./settings/settings";
import { registerShortcuts } from "./shortcuts";
import { TabBar } from "./tabs/TabBar";
import { isDirty, useTabs } from "./tabs/tabsStore";
import { subscribeUiPersistence, useUi } from "./ui/uiStore";

const OPENABLE = /\.(md|markdown|txt)$/i;
const WORD_COUNT_DELAY_MS = 300;

function useStartup() {
  useEffect(() => {
    let off = () => {};
    let cancelled = false;
    void loadSettings().then((s) => {
      if (cancelled) return;
      useUi.getState().hydrate(s, window.matchMedia("(prefers-color-scheme: dark)").matches);
      useRecent.setState({ recent: s.recent });
      off = subscribeUiPersistence((patch) => void saveSettings(patch));
    });
    // A plain browser (design screenshots) has no file system, so show the sample document there.
    if (import.meta.env.DEV && !inTauri() && useTabs.getState().tabs.length === 0) {
      void import("./dev/sample.md?raw").then(({ default: sample }) => {
        if (useTabs.getState().tabs.length) return;
        const id = useTabs.getState().newUntitled();
        const t = useTabs.getState().tabs.find((x) => x.id === id)!;
        useTabs.getState().updateState(id, t.state.update({ changes: { from: 0, insert: sample } }).state);
        useTabs.getState().markSaved(id, "週報.md", { hasBom: false, lineEnding: "crlf" });
      });
    }
    return () => {
      cancelled = true;
      off();
    };
  }, []);
}

function useShortcuts() {
  useEffect(() => {
    const ui = useUi.getState;
    const withActive = (fn: (id: string) => unknown) => () => {
      const id = useTabs.getState().activeId;
      if (id) void fn(id);
    };
    return registerShortcuts({
      "Ctrl+1": () => ui().setMode("split"),
      "Ctrl+2": () => ui().setMode("edit"),
      "Ctrl+3": () => ui().setMode("preview"),
      "Ctrl+Shift+L": () => ui().toggleTheme(),
      "Ctrl+N": newFile,
      "Ctrl+O": () => void openWithDialog(),
      "Ctrl+S": withActive(save),
      "Ctrl+Shift+S": withActive(saveAs),
      "Ctrl+W": withActive(closeTab),
      "Ctrl+Tab": () => useTabs.getState().next(),
      "Ctrl+Shift+Tab": () => useTabs.getState().prev(),
    });
  }, []);
}

/** Close-button guard and drag-and-drop opening. Tauri only. */
function useWindowEvents() {
  useEffect(() => {
    if (!inTauri()) return;
    const win = getCurrentWindow();
    const unlisten = [
      win.onCloseRequested(async (e) => {
        e.preventDefault();
        if (await confirmCloseAll()) await win.destroy();
      }),
      getCurrentWebview().onDragDropEvent((e) => {
        if (e.payload.type === "drop") void openPaths(e.payload.paths.filter((p) => OPENABLE.test(p)));
      }),
    ];
    return () => unlisten.forEach((p) => void p.then((f) => f()));
  }, []);
}

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function App() {
  useStartup();
  useShortcuts();
  useWindowEvents();

  const tab = useTabs((s) => s.tabs.find((t) => t.id === s.activeId));
  const updateState = useTabs((s) => s.updateState);
  const setScroll = useTabs((s) => s.setScroll);
  const syncScroll = useUi((s) => s.syncScroll);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [previewReq, setPreviewReq] = useState<ScrollRequest>();
  const [editorReq, setEditorReq] = useState<ScrollRequest>();

  const doc = tab?.state.doc;
  const text = useMemo(() => doc?.toString() ?? "", [doc]);
  // Counting a large document on every keystroke is wasted work; count after typing pauses.
  const countedText = useDebounced(text, WORD_COUNT_DELAY_MS);
  const words = useMemo(() => countWords(countedText), [countedText]);
  const title = windowTitle(tab);

  // Scroll positions live in a ref while scrolling and are stored on the tab when switching away.
  const lastScroll = useRef(0);
  const prevId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (prevId.current && prevId.current !== tab?.id) setScroll(prevId.current, lastScroll.current);
    prevId.current = tab?.id;
    lastScroll.current = tab?.scrollTop ?? 0;
    // Only tab switches matter here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab?.id]);

  useEffect(() => {
    document.title = title;
    if (inTauri()) void getCurrentWindow().setTitle(title);
  }, [title]);

  return (
    <div className="app">
      <TopBar
        hasDocument={!!tab}
        onOpen={() => void openWithDialog()}
        onSave={() => {
          if (tab) void save(tab.id);
        }}
        recentSlot={<RecentMenu />}
      />
      {tab ? (
        <Workspace
          tabBar={<TabBar />}
          editor={
            <Editor
              state={tab.state}
              onState={(s) => updateState(tab.id, s)}
              onCursor={(line, col) => setCursor({ line, col })}
              scrollTop={tab.scrollTop}
              onScroll={(top, line) => {
                lastScroll.current = top;
                if (syncScroll) setPreviewReq({ line, id: Date.now() });
              }}
              scrollRequest={editorReq}
            />
          }
          preview={
            <Preview
              docKey={tab.id}
              text={text}
              baseDir={tab.path ? dirname(tab.path) : null}
              scrollRequest={previewReq}
              onTopLine={(line) => setEditorReq({ line, id: Date.now() })}
            />
          }
          previewHeaderExtra={<SyncScrollToggle />}
        />
      ) : (
        <EmptyState />
      )}
      {tab ? (
        <StatusBar
          dirty={isDirty(tab)}
          line={cursor.line}
          col={cursor.col}
          words={words}
          lineEnding={tab.lineEnding}
        />
      ) : (
        <footer className="status" />
      )}
      <Dialogs />
    </div>
  );
}
