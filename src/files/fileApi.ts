import { convertFileSrc } from "@tauri-apps/api/core";
import { inTauri } from "../platform";

export type LineEnding = "crlf" | "lf";

/** URL the webview can load a local file from (the folder must be allowed first). */
export function toAssetUrl(absPath: string): string {
  return inTauri() ? convertFileSrc(absPath) : absPath;
}

/** Opens a link in the system browser instead of navigating the app's webview. */
export async function openExternal(url: string): Promise<void> {
  if (!inTauri()) {
    window.open(url, "_blank", "noopener");
    return;
  }
  const { openUrl } = await import("@tauri-apps/plugin-opener");
  await openUrl(url);
}
