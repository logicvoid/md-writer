import { isTauri } from "@tauri-apps/api/core";

/** True when running inside the Tauri webview, false in a plain browser or tests. */
export function inTauri(): boolean {
  return isTauri();
}
