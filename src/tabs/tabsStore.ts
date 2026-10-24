import type { EditorState, Text } from "@codemirror/state";
import { create } from "zustand";
import { createEditorState } from "../editor/extensions";
import type { FileData, LineEnding } from "../files/fileApi";
import { basename, normalizePath } from "../lib/paths";

export interface Tab {
  id: string;
  path: string | null;
  title: string;
  /** Live editor state: content, undo history, selection. */
  state: EditorState;
  /** Document as last saved/opened; dirty = state.doc differs from it. */
  savedDoc: Text;
  hasBom: boolean;
  lineEnding: LineEnding;
  scrollTop: number;
}

export function isDirty(t: Tab): boolean {
  return !t.state.doc.eq(t.savedDoc);
}

interface TabsState {
  tabs: Tab[];
  activeId: string | null;
  /** Untitled numbers only grow within a session, so titles are never reused. */
  untitledCounter: number;
  newUntitled(): string;
  openDoc(path: string, data: FileData): string;
  findByPath(path: string): Tab | undefined;
  activate(id: string): void;
  next(): void;
  prev(): void;
  updateState(id: string, state: EditorState): void;
  setScroll(id: string, top: number): void;
  /** `doc` is the snapshot that was written; defaults to the current document. */
  markSaved(id: string, path: string, data: Pick<FileData, "hasBom" | "lineEnding">, doc?: Text): void;
  remove(id: string): void;
}

function makeTab(path: string | null, title: string, data: FileData): Tab {
  const state = createEditorState(data.content);
  return {
    id: crypto.randomUUID(),
    path,
    title,
    state,
    savedDoc: state.doc,
    hasBom: data.hasBom,
    lineEnding: data.lineEnding,
    scrollTop: 0,
  };
}

export const useTabs = create<TabsState>((set, get) => {
  const patch = (id: string, fn: (t: Tab) => Partial<Tab>) =>
    set({ tabs: get().tabs.map((t) => (t.id === id ? { ...t, ...fn(t) } : t)) });

  const step = (delta: number) => {
    const { tabs, activeId } = get();
    if (!tabs.length) return;
    const i = tabs.findIndex((t) => t.id === activeId);
    set({ activeId: tabs[(i + delta + tabs.length) % tabs.length].id });
  };

  return {
    tabs: [],
    activeId: null,
    untitledCounter: 0,

    newUntitled() {
      const n = get().untitledCounter + 1;
      const tab = makeTab(null, `未命名-${n}`, { content: "", hasBom: false, lineEnding: "crlf" });
      set({ tabs: [...get().tabs, tab], activeId: tab.id, untitledCounter: n });
      return tab.id;
    },

    openDoc(path, data) {
      const existing = get().findByPath(path);
      if (existing) {
        set({ activeId: existing.id });
        return existing.id;
      }
      const tab = makeTab(path, basename(path), data);
      set({ tabs: [...get().tabs, tab], activeId: tab.id });
      return tab.id;
    },

    findByPath(path) {
      const key = normalizePath(path);
      return get().tabs.find((t) => t.path !== null && normalizePath(t.path) === key);
    },

    activate: (id) => set({ activeId: id }),
    next: () => step(1),
    prev: () => step(-1),
    updateState: (id, state) => patch(id, () => ({ state })),
    setScroll: (id, top) => patch(id, () => ({ scrollTop: top })),

    markSaved(id, path, data, doc) {
      patch(id, (t) => ({ path, title: basename(path), savedDoc: doc ?? t.state.doc, ...data }));
    },

    remove(id) {
      const { tabs, activeId } = get();
      const i = tabs.findIndex((t) => t.id === id);
      if (i < 0) return;
      const rest = tabs.filter((t) => t.id !== id);
      let nextActive = activeId;
      if (activeId === id) nextActive = (rest[i] ?? rest[i - 1])?.id ?? null;
      set({ tabs: rest, activeId: nextActive });
    },
  };
});
