import { confirmSave, showError } from "../dialogs/dialogStore";
import { basename } from "../lib/paths";
import { isDirty, useTabs, type Tab } from "../tabs/tabsStore";
import {
  describeError,
  FileApiError,
  pickOpenPaths,
  pickSavePath,
  readTextFile,
  writeTextFile,
} from "./fileApi";
import { useRecent } from "./recent";

const tabs = () => useTabs.getState();
const findTab = (id: string) => tabs().tabs.find((t) => t.id === id);

async function openOne(path: string, fromRecent: boolean): Promise<void> {
  const existing = tabs().findByPath(path);
  if (existing) {
    tabs().activate(existing.id);
    return;
  }
  try {
    const data = await readTextFile(path);
    tabs().openDoc(path, data);
    useRecent.getState().add(path);
  } catch (e) {
    if (fromRecent && e instanceof FileApiError && e.kind === "NotFound") {
      useRecent.getState().remove(path);
      await showError(`找不到「${basename(path)}」，已從最近開啟清單移除。`);
    } else {
      await showError(`無法開啟「${basename(path)}」：${describeError(e)}`);
    }
  }
}

export async function openPaths(paths: string[]): Promise<void> {
  for (const p of paths) await openOne(p, false);
}

export function openRecent(path: string): Promise<void> {
  return openOne(path, true);
}

export async function openWithDialog(): Promise<void> {
  await openPaths(await pickOpenPaths());
}

export function newFile(): void {
  tabs().newUntitled();
}

async function writeTab(tab: Tab, path: string): Promise<boolean> {
  // Snapshot what is written, so typing during the write keeps the tab dirty.
  const doc = tab.state.doc;
  try {
    await writeTextFile(path, { content: doc.toString(), hasBom: tab.hasBom, lineEnding: tab.lineEnding });
  } catch (e) {
    await showError(`無法儲存「${tab.title}」：${describeError(e)}`);
    return false;
  }
  tabs().markSaved(tab.id, path, { hasBom: tab.hasBom, lineEnding: tab.lineEnding }, doc);
  return true;
}

export async function saveAs(id: string): Promise<boolean> {
  const tab = findTab(id);
  if (!tab) return false;
  const path = await pickSavePath(tab.path ?? tab.title);
  if (!path) return false;
  // Never leave two tabs on one file: a clean tab there is replaced, a dirty one blocks the save.
  const other = tabs().findByPath(path);
  if (other && other.id !== id && isDirty(other)) {
    await showError(`「${other.title}」已在另一個分頁開啟，且有尚未儲存的修改。請先儲存或關閉那個分頁。`);
    return false;
  }
  if (!(await writeTab(tab, path))) return false;
  if (other && other.id !== id) tabs().remove(other.id);
  useRecent.getState().add(path);
  return true;
}

export async function save(id: string): Promise<boolean> {
  const tab = findTab(id);
  if (!tab) return false;
  if (!tab.path) return saveAs(id);
  return writeTab(tab, tab.path);
}

export async function closeTab(id: string): Promise<boolean> {
  const tab = findTab(id);
  if (!tab) return true;
  if (isDirty(tab)) {
    tabs().activate(id);
    const choice = await confirmSave(tab.title);
    if (choice === "cancel") return false;
    if (choice === "save" && !(await save(id))) return false;
  }
  tabs().remove(id);
  return true;
}

/** Asks about each unsaved tab in order; false as soon as the user cancels one. */
export async function confirmCloseAll(): Promise<boolean> {
  for (const t of tabs().tabs.filter(isDirty)) {
    if (!(await closeTab(t.id))) return false;
  }
  return true;
}

export function windowTitle(tab: Tab | undefined): string {
  if (!tab) return "md-writer";
  return `${isDirty(tab) ? "● " : ""}${tab.title} — md-writer`;
}
