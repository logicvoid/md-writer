import { createScrollGuard, lineToOffset, offsetToLine } from "./scrollSync";

describe("scroll guard", () => {
  test("reports scrolls that follow the user's own input", () => {
    const g = createScrollGuard();
    g.markUser(1000);
    expect(g.shouldReport(1200)).toBe(true);
  });

  test("ignores scrolls with no recent input from the user (layout shifts, editor re-measure)", () => {
    const g = createScrollGuard();
    expect(g.shouldReport(1000)).toBe(false);
    g.markUser(1000);
    expect(g.shouldReport(2500)).toBe(false);
  });

  test("programmatic scrolls are ignored for 100ms, then user scrolls count again", () => {
    const g = createScrollGuard();
    g.markUser(1000);
    g.markProgrammatic(1010);
    expect(g.shouldReport(1050)).toBe(false);
    // A clamped write fires no event; the guard must not swallow the next real scroll.
    g.markUser(1200);
    expect(g.shouldReport(1210)).toBe(true);
  });

  test("a forced report (restore after tab switch) goes through once", () => {
    const g = createScrollGuard();
    g.forceNext();
    expect(g.shouldReport(5000)).toBe(true);
    expect(g.shouldReport(5001)).toBe(false);
  });
});

test("many anchors still interpolate correctly (binary search)", () => {
  const many = Array.from({ length: 10_000 }, (_, i) => ({ line: i * 2, top: i * 30 }));
  expect(lineToOffset(many, 9001)).toBe(135_015);
  expect(offsetToLine(many, 135_015)).toBe(9001);
});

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
