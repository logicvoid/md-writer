import { create } from "zustand";

export type SaveChoice = "save" | "discard" | "cancel";

export interface DialogButton {
  label: string;
  value: string;
  primary?: boolean;
}

export interface DialogEntry {
  id: number;
  title: string;
  body?: string;
  /** Left-to-right order; the primary one gets initial focus and answers Enter. */
  buttons: DialogButton[];
  /** Value returned when the user presses Escape. */
  cancelValue: string;
  resolve: (value: string) => void;
}

interface DialogsState {
  /** Only the first entry is shown; the rest wait their turn. */
  queue: DialogEntry[];
  answer(id: number, value: string): void;
}

let seq = 0;

export const useDialogs = create<DialogsState>((set, get) => ({
  queue: [],
  answer(id, value) {
    const entry = get().queue.find((d) => d.id === id);
    set({ queue: get().queue.filter((d) => d.id !== id) });
    entry?.resolve(value);
  },
}));

function enqueue(entry: Omit<DialogEntry, "id" | "resolve">): Promise<string> {
  return new Promise((resolve) => {
    useDialogs.setState((s) => ({ queue: [...s.queue, { ...entry, id: ++seq, resolve }] }));
  });
}

export function confirmSave(fileName: string): Promise<SaveChoice> {
  return enqueue({
    title: `要儲存「${fileName}」的變更嗎？`,
    body: "不儲存的話，這次的修改會遺失。",
    buttons: [
      // Windows order: the primary action comes first.
      { label: "儲存", value: "save", primary: true },
      { label: "不儲存", value: "discard" },
      { label: "取消", value: "cancel" },
    ],
    cancelValue: "cancel",
  }) as Promise<SaveChoice>;
}

export async function showError(message: string): Promise<void> {
  await enqueue({ title: message, buttons: [{ label: "確定", value: "ok", primary: true }], cancelValue: "ok" });
}
