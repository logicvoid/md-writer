import { create } from "zustand";
import { clampRatio, DEFAULT_RATIO } from "../layout/splitMath";
import type { Settings, ViewMode } from "../settings/settings";
import { applyTheme, resolveInitialTheme, type Theme } from "../theme/theme";

interface UiState {
  mode: ViewMode;
  splitRatio: number;
  theme: Theme;
  syncScroll: boolean;
  setMode(m: ViewMode): void;
  setSplitRatio(r: number): void;
  resetSplit(): void;
  toggleTheme(): void;
  setSyncScroll(b: boolean): void;
  hydrate(s: Settings, systemDark: boolean): void;
}

export const useUi = create<UiState>((set, get) => ({
  mode: "split",
  splitRatio: 0.52,
  theme: "dark",
  syncScroll: true,
  setMode: (mode) => set({ mode }),
  setSplitRatio: (r) => set({ splitRatio: clampRatio(r) }),
  resetSplit: () => set({ splitRatio: DEFAULT_RATIO }),
  toggleTheme: () => {
    const theme: Theme = get().theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    set({ theme });
  },
  setSyncScroll: (syncScroll) => set({ syncScroll }),
  hydrate: (s, systemDark) => {
    const theme = resolveInitialTheme(s.theme, systemDark);
    applyTheme(theme);
    set({ mode: s.mode, splitRatio: clampRatio(s.splitRatio), syncScroll: s.syncScroll, theme });
  },
}));

const PERSISTED = ["mode", "splitRatio", "theme", "syncScroll"] as const;

/** Calls `save` with just the persisted fields that changed. Hydration is not echoed back. */
export function subscribeUiPersistence(save: (patch: Partial<Settings>) => void): () => void {
  return useUi.subscribe((next, prev) => {
    const patch: Partial<Settings> = {};
    for (const k of PERSISTED) {
      if (next[k] !== prev[k]) (patch as Record<string, unknown>)[k] = next[k];
    }
    if (Object.keys(patch).length) save(patch);
  });
}
