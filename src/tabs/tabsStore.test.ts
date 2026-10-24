import type { FileData } from "../files/fileApi";
import { isDirty, useTabs } from "./tabsStore";

const s = () => useTabs.getState();
const file = (content: string, lineEnding: FileData["lineEnding"] = "lf"): FileData => ({
  content,
  hasBom: false,
  lineEnding,
});
const tab = (id: string) => s().tabs.find((t) => t.id === id)!;

beforeEach(() => useTabs.setState({ tabs: [], activeId: null, untitledCounter: 0 }));

test("new untitled tab defaults: CRLF, no BOM, active", () => {
  const id = s().newUntitled();
  expect(tab(id)).toMatchObject({ path: null, title: "未命名-1", hasBom: false, lineEnding: "crlf" });
  expect(s().activeId).toBe(id);
  expect(isDirty(tab(id))).toBe(false);
});

test("untitled numbering never reuses", () => {
  const a = s().newUntitled();
  s().newUntitled();
  s().remove(a);
  s().newUntitled();
  expect(s().tabs.map((t) => t.title)).toEqual(["未命名-2", "未命名-3"]);
});

test("openDoc keeps file metadata and title", () => {
  const id = s().openDoc("D:\\Notes\\週報.md", { content: "# a\n", hasBom: true, lineEnding: "crlf" });
  expect(tab(id)).toMatchObject({ path: "D:\\Notes\\週報.md", title: "週報.md", hasBom: true, lineEnding: "crlf" });
  expect(tab(id).state.doc.toString()).toBe("# a\n");
});

test("opening the same file with different spelling focuses existing tab", () => {
  const id = s().openDoc("D:\\Notes\\週報.md", file("x"));
  s().newUntitled();
  const again = s().openDoc("d:/notes/週報.md", file("x"));
  expect(again).toBe(id);
  expect(s().tabs).toHaveLength(2);
  expect(s().activeId).toBe(id);
  expect(s().findByPath("D:/NOTES/週報.md")?.id).toBe(id);
});

test("dirty follows doc vs saved snapshot, undo back to saved is clean", () => {
  const id = s().openDoc("a.md", file("abc"));
  const edited = tab(id).state.update({ changes: { from: 3, insert: "d" } }).state;
  s().updateState(id, edited);
  expect(isDirty(tab(id))).toBe(true);
  s().updateState(id, tab(id).state.update({ changes: { from: 3, to: 4 } }).state);
  expect(isDirty(tab(id))).toBe(false);
});

test("markSaved resets dirty and updates untitled path and title", () => {
  const id = s().newUntitled();
  s().updateState(id, tab(id).state.update({ changes: { from: 0, insert: "hi" } }).state);
  s().markSaved(id, "D:\\x\\新檔.md", { hasBom: false, lineEnding: "crlf" });
  expect(tab(id)).toMatchObject({ path: "D:\\x\\新檔.md", title: "新檔.md" });
  expect(isDirty(tab(id))).toBe(false);
});

test("remove active picks right neighbour, else left", () => {
  const a = s().openDoc("a.md", file(""));
  const b = s().openDoc("b.md", file(""));
  const c = s().openDoc("c.md", file(""));
  s().activate(b);
  s().remove(b);
  expect(s().activeId).toBe(c);
  s().remove(c);
  expect(s().activeId).toBe(a);
  s().remove(a);
  expect(s().activeId).toBeNull();
});

test("removing an inactive tab keeps the active one", () => {
  const a = s().openDoc("a.md", file(""));
  const b = s().openDoc("b.md", file(""));
  s().remove(a);
  expect(s().activeId).toBe(b);
});

test("next/prev wrap around", () => {
  const a = s().openDoc("a.md", file(""));
  const b = s().openDoc("b.md", file(""));
  const c = s().openDoc("c.md", file(""));
  s().next();
  expect(s().activeId).toBe(a);
  s().prev();
  expect(s().activeId).toBe(c);
  s().prev();
  expect(s().activeId).toBe(b);
});

test("setScroll stores per-tab scroll position", () => {
  const a = s().openDoc("a.md", file(""));
  s().setScroll(a, 120);
  expect(tab(a).scrollTop).toBe(120);
});
