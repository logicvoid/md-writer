import { basename, dirname, joinPath, normalizePath } from "./paths";

test("joinPath resolves ./ and ../ with either slash", () => {
  expect(joinPath("D:\\a\\b", "../c.png")).toBe("D:\\a\\c.png");
  expect(joinPath("D:\\a", "./x/y.png")).toBe("D:\\a\\x\\y.png");
  expect(joinPath("D:\\筆記", "圖 1.png")).toBe("D:\\筆記\\圖 1.png");
  expect(joinPath("D:\\a", "..\\..\\..\\z.png")).toBe("D:\\z.png");
});

test("normalizePath ignores case and slash style", () => {
  expect(normalizePath("D:/Notes/A.md")).toBe(normalizePath("d:\\notes\\a.md"));
  expect(normalizePath("D:\\notes\\.\\a.md")).toBe(normalizePath("d:\\notes\\a.md"));
});

test("basename and dirname", () => {
  expect(basename("D:\\a\\週報.md")).toBe("週報.md");
  expect(basename("D:/a/b.md")).toBe("b.md");
  expect(dirname("D:\\a\\週報.md")).toBe("D:\\a");
  expect(dirname("D:\\a.md")).toBe("D:\\");
});
