import { clampRatio, DEFAULT_RATIO, ratioFromPointer } from "./splitMath";

test("ratioFromPointer clamps to 20–80%", () => {
  expect(ratioFromPointer(100, 0, 1000)).toBe(0.2);
  expect(ratioFromPointer(500, 0, 1000)).toBe(0.5);
  expect(ratioFromPointer(990, 0, 1000)).toBe(0.8);
});

test("ratioFromPointer accounts for container offset", () => {
  expect(ratioFromPointer(700, 200, 1000)).toBe(0.5);
});

test("clampRatio and default", () => {
  expect(clampRatio(1)).toBe(0.8);
  expect(clampRatio(0)).toBe(0.2);
  expect(DEFAULT_RATIO).toBe(0.5);
});
