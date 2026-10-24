import { addRecent, removeRecent, useRecent } from "./recent";

test("addRecent puts newest first, dedupes case-insensitively, caps at 10", () => {
  const list = Array.from({ length: 10 }, (_, i) => `D:\\n\\${i}.md`);
  const out = addRecent(list, "d:/n/5.md");
  expect(out[0]).toBe("d:/n/5.md");
  expect(out).toHaveLength(10);
  expect(out.filter((p) => p.toLowerCase().includes("5.md"))).toHaveLength(1);
  const withNew = addRecent(list, "D:\\n\\new.md");
  expect(withNew).toHaveLength(10);
  expect(withNew[0]).toBe("D:\\n\\new.md");
  expect(withNew).not.toContain("D:\\n\\9.md");
});

test("removeRecent matches any spelling", () => {
  expect(removeRecent(["D:\\a.md", "D:\\b.md"], "d:/A.md")).toEqual(["D:\\b.md"]);
});

test("store add/remove/clear", () => {
  useRecent.setState({ recent: [] });
  useRecent.getState().add("D:\\a.md");
  useRecent.getState().add("D:\\b.md");
  expect(useRecent.getState().recent).toEqual(["D:\\b.md", "D:\\a.md"]);
  useRecent.getState().remove("D:\\b.md");
  expect(useRecent.getState().recent).toEqual(["D:\\a.md"]);
  useRecent.getState().clear();
  expect(useRecent.getState().recent).toEqual([]);
});
