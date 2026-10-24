import { describeError, FileApiError, readTextFile, writeTextFile } from "./fileApi";

// Each test sets its own implementation. Resetting or clearing a spy that has
// thrown makes this Vitest version re-raise the recorded throw, so there is no beforeEach.
const tauri = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: async (...args: unknown[]) => tauri.invoke(...args),
  isTauri: () => true,
  convertFileSrc: (p: string) => p,
}));
const mockInvoke = tauri.invoke;

test("invoke errors become FileApiError with kind", async () => {
  mockInvoke.mockImplementation(() => {
    throw { kind: "PermissionDenied" };
  });
  await expect(writeTextFile("a.md", { content: "", hasBom: false, lineEnding: "lf" })).rejects.toMatchObject({
    kind: "PermissionDenied",
  });
});

test("Other errors keep their message", async () => {
  mockInvoke.mockImplementation(() => {
    throw { kind: "Other", message: "disk full" };
  });
  const err = await readTextFile("a.md").catch((e) => e);
  expect(err).toBeInstanceOf(FileApiError);
  expect(describeError(err)).toBe("disk full");
});

test("describeError maps kinds to Chinese", () => {
  expect(describeError(new FileApiError("NotUtf8"))).toBe("這個檔案不是 UTF-8 編碼");
  expect(describeError(new FileApiError("NotFound"))).toBe("找不到檔案或資料夾");
  expect(describeError(new FileApiError("PermissionDenied"))).toBe("沒有權限（檔案可能是唯讀或被其他程式鎖住）");
  expect(describeError(new FileApiError("Other", "disk full"))).toBe("disk full");
  expect(describeError("boom")).toBe("boom");
});

test("write sends camelCase args", async () => {
  mockInvoke.mockReturnValue(undefined);
  await writeTextFile("a.md", { content: "x", hasBom: true, lineEnding: "crlf" });
  expect(mockInvoke).toHaveBeenCalledWith("write_text_file", {
    path: "a.md",
    content: "x",
    hasBom: true,
    lineEnding: "crlf",
  });
});

test("read returns the decoded file", async () => {
  mockInvoke.mockReturnValue({ content: "# a\n", hasBom: false, lineEnding: "lf" });
  await expect(readTextFile("D:\\筆記\\a.md")).resolves.toEqual({ content: "# a\n", hasBom: false, lineEnding: "lf" });
  expect(mockInvoke).toHaveBeenCalledWith("read_text_file", { path: "D:\\筆記\\a.md" });
});
