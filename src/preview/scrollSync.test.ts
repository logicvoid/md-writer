import { lineToOffset, offsetToLine } from "./scrollSync";

const anchors = [
  { line: 0, top: 0 },
  { line: 10, top: 200 },
  { line: 20, top: 600 },
];

test("interpolates between anchors", () => {
  expect(lineToOffset(anchors, 5)).toBe(100);
  expect(lineToOffset(anchors, 15)).toBe(400);
  expect(offsetToLine(anchors, 400)).toBe(15);
  expect(offsetToLine(anchors, 100)).toBe(5);
});

test("clamps outside range", () => {
  expect(lineToOffset(anchors, 99)).toBe(600);
  expect(offsetToLine(anchors, -50)).toBe(0);
  expect(offsetToLine(anchors, 9999)).toBe(20);
});

test("empty anchors return 0", () => {
  expect(lineToOffset([], 3)).toBe(0);
  expect(offsetToLine([], 3)).toBe(0);
});

test("two anchors on the same top do not divide by zero", () => {
  const same = [{ line: 0, top: 0 }, { line: 4, top: 0 }, { line: 8, top: 80 }];
  expect(Number.isFinite(offsetToLine(same, 0))).toBe(true);
  expect(offsetToLine(same, 40)).toBe(6);
});
