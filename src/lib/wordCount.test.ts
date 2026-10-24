import { countWords } from "./wordCount";

test("CJK chars count 1 each, latin by word", () => {
  expect(countWords("這週完成 editor core")).toBe(6);
  expect(countWords("## 標題\n- item one")).toBe(4);
});

test("empty and symbol-only text is zero", () => {
  expect(countWords("")).toBe(0);
  expect(countWords("--- **  ##")).toBe(0);
});

test("contractions and hyphenated words count once", () => {
  expect(countWords("don't over-engineer")).toBe(2);
});
