import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { inTauri } from "../platform";

export type LineEnding = "crlf" | "lf";

export interface FileData {
  /** Always LF-separated; the on-disk style is kept in lineEnding. */
  content: string;
  hasBom: boolean;
  lineEnding: LineEnding;
}

export type FileErrorKind = "NotUtf8" | "NotFound" | "PermissionDenied" | "Other";

export class FileApiError extends Error {
  constructor(
    public kind: FileErrorKind,
    message: string = kind,
  ) {
    super(message);
    this.name = "FileApiError";
  }
}

function toFileError(e: unknown): FileApiError {
  if (e instanceof FileApiError) return e;
  if (e && typeof e === "object" && "kind" in e) {
    const { kind, message } = e as { kind: FileErrorKind; message?: string };
    return new FileApiError(kind, message ?? kind);
  }
  return new FileApiError("Other", String(e));
}

async function call<T>(cmd: string, args: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args);
  } catch (e) {
    throw toFileError(e);
  }
}

export function readTextFile(path: string): Promise<FileData> {
  return call("read_text_file", { path });
}

export function writeTextFile(path: string, data: FileData): Promise<void> {
  return call("write_text_file", { path, content: data.content, hasBom: data.hasBom, lineEnding: data.lineEnding });
}

/** Lets the preview load exactly these image files through the asset protocol. */
export function allowAssetFiles(files: string[]): Promise<void> {
  return inTauri() && files.length ? call("allow_asset_files", { files }) : Promise.resolve();
}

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

const MD_FILTERS = [
  { name: "Markdown", extensions: ["md", "markdown"] },
  { name: "文字檔", extensions: ["txt"] },
];

export async function pickOpenPaths(): Promise<string[]> {
  if (!inTauri()) return [];
  const { open } = await import("@tauri-apps/plugin-dialog");
  const picked = await open({ multiple: true, directory: false, filters: MD_FILTERS });
  if (!picked) return [];
  return Array.isArray(picked) ? picked : [picked];
}

/** `defaultPath` is the current path (dialog opens in its folder) or, for untitled tabs, a file name. */
export async function pickSavePath(defaultPath: string): Promise<string | null> {
  if (!inTauri()) return null;
  const { save } = await import("@tauri-apps/plugin-dialog");
  const name = /\.(md|markdown|txt)$/i.test(defaultPath) ? defaultPath : `${defaultPath}.md`;
  return (await save({ defaultPath: name, filters: MD_FILTERS })) ?? null;
}

const REASONS: Record<Exclude<FileErrorKind, "Other">, string> = {
  NotUtf8: "這個檔案不是 UTF-8 編碼",
  NotFound: "找不到檔案或資料夾",
  PermissionDenied: "沒有權限（檔案可能是唯讀或被其他程式鎖住）",
};

export function describeError(e: unknown): string {
  if (e instanceof FileApiError) return e.kind === "Other" ? e.message : REASONS[e.kind];
  return e instanceof Error ? e.message : String(e);
}
