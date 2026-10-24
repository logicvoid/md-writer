import type { Store } from "@tauri-apps/plugin-store";
import { clampRatio } from "../layout/splitMath";
import { inTauri } from "../platform";
import type { Theme } from "../theme/theme";

export type ViewMode = "split" | "edit" | "preview";

export interface Settings {
  /** null until the user picks one; then the app follows the system setting. */
  theme: Theme | null;
  mode: ViewMode;
  splitRatio: number;
  syncScroll: boolean;
  recent: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  theme: null,
  mode: "split",
  splitRatio: 0.52,
  syncScroll: true,
  recent: [],
};

const MAX_RECENT = 10;
const MODES: ViewMode[] = ["split", "edit", "preview"];

/** Builds valid settings from whatever was on disk; anything malformed falls back to the default. */
export function mergeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    theme: r.theme === "dark" || r.theme === "light" ? r.theme : d.theme,
    mode: MODES.includes(r.mode as ViewMode) ? (r.mode as ViewMode) : d.mode,
    splitRatio:
      typeof r.splitRatio === "number" && Number.isFinite(r.splitRatio)
        ? clampRatio(r.splitRatio)
        : d.splitRatio,
    syncScroll: typeof r.syncScroll === "boolean" ? r.syncScroll : d.syncScroll,
    recent: Array.isArray(r.recent)
      ? r.recent.filter((p): p is string => typeof p === "string").slice(0, MAX_RECENT)
      : d.recent,
  };
}

const KEY = "settings";
let storePromise: Promise<Store> | null = null;

function getStore(): Promise<Store> {
  storePromise ??= import("@tauri-apps/plugin-store").then(({ load }) =>
    load("settings.json", { defaults: {}, autoSave: 300 }),
  );
  return storePromise;
}

export async function loadSettings(): Promise<Settings> {
  if (!inTauri()) return DEFAULT_SETTINGS;
  const store = await getStore();
  return mergeSettings(await store.get(KEY));
}

/** Merges the patch into what is stored; the store's autoSave batches frequent writes. */
export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  if (!inTauri()) return;
  const store = await getStore();
  const current = mergeSettings(await store.get(KEY));
  await store.set(KEY, { ...current, ...patch });
}
