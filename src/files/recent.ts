import { create } from "zustand";
import { normalizePath } from "../lib/paths";
import { saveSettings } from "../settings/settings";

const MAX_RECENT = 10;

export function addRecent(list: string[], path: string): string[] {
  return [path, ...removeRecent(list, path)].slice(0, MAX_RECENT);
}

export function removeRecent(list: string[], path: string): string[] {
  const key = normalizePath(path);
  return list.filter((p) => normalizePath(p) !== key);
}

interface RecentState {
  recent: string[];
  add(path: string): void;
  remove(path: string): void;
  clear(): void;
}

export const useRecent = create<RecentState>((set, get) => {
  const update = (recent: string[]) => {
    set({ recent });
    void saveSettings({ recent });
  };
  return {
    recent: [],
    add: (path) => update(addRecent(get().recent, path)),
    remove: (path) => update(removeRecent(get().recent, path)),
    clear: () => update([]),
  };
});
