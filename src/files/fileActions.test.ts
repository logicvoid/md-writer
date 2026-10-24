import { isDirty, useTabs } from "../tabs/tabsStore";
import { FileApiError } from "./fileApi";
import {
  closeTab,
  confirmCloseAll,
  newFile,
  openPaths,
  openRecent,
  save,
  saveAs,
  windowTitle,
} from "./fileActions";
import { useRecent } from "./recent";

// Spies are swapped for fresh ones in beforeEach (never reset; see fileApi.test.ts),
// and the module mocks call them through async wrappers.
const api = vi.hoisted(() => ({
  readTextFile: vi.fn(),
  writeTextFile: vi.fn(),
  pickOpenPaths: vi.fn(),
  pickSavePath: vi.fn(),
  confirmSave: vi.fn(),
  showError: vi.fn(),
}));
vi.mock("./fileApi", async (orig) => ({
  ...(await orig<typeof import("./fileApi")>()),
  readTextFile: async (p: string) => api.readTextFile(p),
  writeTextFile: async (p: string, d: unknown) => api.writeTextFile(p, d),
  pickOpenPaths: async () => api.pickOpenPaths(),
  pickSavePath: async (n: string) => api.pickSavePath(n),
}));
vi.mock("../dialogs/dialogStore", () => ({
  confirmSave: async (n: string) => api.confirmSave(n),
  showError: async (m: string) => api.showError(m),
}));

const tabs = () => useTabs.getState().tabs;
const tab = (id: string) => tabs().find((t) => t.id === id)!;

function openDirtyTab(path: string): string {
  const id = useTabs.getState().openDoc(path, { content: "x", hasBom: false, lineEnding: "lf" });
  const t = tab(id);
  useTabs.getState().updateState(id, t.state.update({ changes: { from: 1, insert: "y" } }).state);
  return id;
}

beforeEach(() => {
  for (const k of Object.keys(api) as (keyof typeof api)[]) api[k] = vi.fn();
  api.readTextFile = vi.fn(() => ({ content: "# hi\n", hasBom: false, lineEnding: "lf" }));
  useTabs.setState({ tabs: [], activeId: null, untitledCounter: 0 });
  useRecent.setState({ recent: [] });
});

test("save on untitled goes through Save As", async () => {
  api.pickSavePath = vi.fn(() => "D:\\x\\a.md");
  const id = useTabs.getState().newUntitled();
  expect(await save(id)).toBe(true);
  expect(api.pickSavePath).toHaveBeenCalledWith("未命名-1");
  expect(api.writeTextFile).toHaveBeenCalledWith("D:\\x\\a.md", { content: "", lineEnding: "crlf", hasBom: false });
  expect(tab(id).title).toBe("a.md");
  expect(useRecent.getState().recent).toEqual(["D:\\x\\a.md"]);
});

test("Save As onto a file open in a clean tab replaces that tab", async () => {
  const other = useTabs.getState().openDoc("D:\\a.md", { content: "old", hasBom: false, lineEnding: "lf" });
  api.pickSavePath = vi.fn(() => "d:/A.md");
  const id = useTabs.getState().newUntitled();
  expect(await saveAs(id)).toBe(true);
  expect(tabs().map((t) => t.id)).toEqual([id]);
  expect(useTabs.getState().findByPath("D:\\a.md")?.id).toBe(id);
  expect(tabs().some((t) => t.id === other)).toBe(false);
});

test("Save As onto a file open with unsaved changes is refused", async () => {
  openDirtyTab("D:\\a.md");
  api.pickSavePath = vi.fn(() => "D:\\a.md");
  const id = useTabs.getState().newUntitled();
  expect(await saveAs(id)).toBe(false);
  expect(api.writeTextFile).not.toHaveBeenCalled();
  expect(api.showError).toHaveBeenCalledWith("「a.md」已在另一個分頁開啟，且有尚未儲存的修改。請先儲存或關閉那個分頁。");
  expect(tab(id).path).toBeNull();
});

test("Save As starts in the file's current folder", async () => {
  const id = useTabs.getState().openDoc("D:\\notes\\a.md", { content: "", hasBom: false, lineEnding: "lf" });
  api.pickSavePath = vi.fn(() => null);
  await saveAs(id);
  expect(api.pickSavePath).toHaveBeenCalledWith("D:\\notes\\a.md");
});

test("cancelled Save As changes nothing", async () => {
  api.pickSavePath = vi.fn(() => null);
  const id = useTabs.getState().newUntitled();
  expect(await saveAs(id)).toBe(false);
  expect(api.writeTextFile).not.toHaveBeenCalled();
  expect(tab(id).path).toBeNull();
});

test("save keeps the file's BOM and line ending", async () => {
  const id = useTabs.getState().openDoc("D:\\a.md", { content: "a\n", hasBom: true, lineEnding: "crlf" });
  await save(id);
  expect(api.writeTextFile).toHaveBeenCalledWith("D:\\a.md", { content: "a\n", hasBom: true, lineEnding: "crlf" });
});

test("failed save keeps tab dirty and shows error", async () => {
  const id = openDirtyTab("D:\\x\\a.md");
  api.writeTextFile = vi.fn(() => {
    throw new FileApiError("PermissionDenied");
  });
  expect(await save(id)).toBe(false);
  expect(api.showError).toHaveBeenCalledWith("無法儲存「a.md」：沒有權限（檔案可能是唯讀或被其他程式鎖住）");
  expect(isDirty(tab(id))).toBe(true);
  expect(tab(id).state.doc.toString()).toBe("xy");
});

test("typing while the save is in flight stays dirty", async () => {
  const id = openDirtyTab("D:\\a.md");
  api.writeTextFile = vi.fn(() => {
    const t = tab(id);
    useTabs.getState().updateState(id, t.state.update({ changes: { from: 2, insert: "z" } }).state);
  });
  await save(id);
  expect(isDirty(tab(id))).toBe(true);
});

test("close dirty tab: cancel keeps it, discard closes it", async () => {
  const id = openDirtyTab("a.md");
  api.confirmSave = vi.fn(() => "cancel");
  expect(await closeTab(id)).toBe(false);
  expect(tabs()).toHaveLength(1);
  api.confirmSave = vi.fn(() => "discard");
  expect(await closeTab(id)).toBe(true);
  expect(tabs()).toHaveLength(0);
});

test("close dirty tab: choosing save but save fails keeps tab", async () => {
  const id = openDirtyTab("D:\\a.md");
  api.confirmSave = vi.fn(() => "save");
  api.writeTextFile = vi.fn(() => {
    throw new FileApiError("NotFound");
  });
  expect(await closeTab(id)).toBe(false);
  expect(tabs()).toHaveLength(1);
});

test("closing a clean tab does not ask", async () => {
  const id = useTabs.getState().openDoc("a.md", { content: "", hasBom: false, lineEnding: "lf" });
  expect(await closeTab(id)).toBe(true);
  expect(api.confirmSave).not.toHaveBeenCalled();
});

test("confirmCloseAll stops at first cancel", async () => {
  openDirtyTab("a.md");
  openDirtyTab("b.md");
  api.confirmSave = vi.fn().mockReturnValueOnce("discard").mockReturnValueOnce("cancel");
  expect(await confirmCloseAll()).toBe(false);
  expect(tabs().map((t) => t.title)).toEqual(["b.md"]);
});

test("confirmCloseAll with nothing dirty is true without asking", async () => {
  useTabs.getState().openDoc("a.md", { content: "", hasBom: false, lineEnding: "lf" });
  expect(await confirmCloseAll()).toBe(true);
  expect(api.confirmSave).not.toHaveBeenCalled();
});

test("openPaths opens and records recent", async () => {
  await openPaths(["D:\\筆記\\週報 v2.md"]);
  expect(tabs()).toHaveLength(1);
  expect(tabs()[0].title).toBe("週報 v2.md");
  expect(useRecent.getState().recent).toEqual(["D:\\筆記\\週報 v2.md"]);
});

test("opening an already open file focuses it without re-reading", async () => {
  await openPaths(["D:\\a.md"]);
  useTabs.getState().newUntitled();
  await openPaths(["d:/A.md"]);
  expect(api.readTextFile).toHaveBeenCalledTimes(1);
  expect(useTabs.getState().activeId).toBe(tabs()[0].id);
});

test("non-UTF-8 file is not opened; later files still open", async () => {
  api.readTextFile = vi.fn((p: string) => {
    if (p.includes("old")) throw new FileApiError("NotUtf8");
    return { content: "", hasBom: false, lineEnding: "lf" };
  });
  await openPaths(["D:\\old.md", "D:\\new.md"]);
  expect(tabs().map((t) => t.title)).toEqual(["new.md"]);
  expect(api.showError).toHaveBeenCalledWith("無法開啟「old.md」：這個檔案不是 UTF-8 編碼");
});

test("missing recent file is removed from the list", async () => {
  useRecent.setState({ recent: ["D:\\gone.md", "D:\\b.md"] });
  api.readTextFile = vi.fn(() => {
    throw new FileApiError("NotFound");
  });
  await openRecent("D:\\gone.md");
  expect(api.showError).toHaveBeenCalledWith("找不到「gone.md」，已從最近開啟清單移除。");
  expect(useRecent.getState().recent).toEqual(["D:\\b.md"]);
});

test("newFile adds an untitled tab", () => {
  newFile();
  expect(tabs()[0].title).toBe("未命名-1");
});

test("window title shows dirty marker", () => {
  expect(windowTitle(undefined)).toBe("md-writer");
  const id = openDirtyTab("D:\\週報.md");
  expect(windowTitle(tab(id))).toBe("● 週報.md — md-writer");
  const clean = useTabs.getState().openDoc("D:\\b.md", { content: "", hasBom: false, lineEnding: "lf" });
  expect(windowTitle(tab(clean))).toBe("b.md — md-writer");
});
