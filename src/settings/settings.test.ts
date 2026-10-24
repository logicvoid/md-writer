import { DEFAULT_SETTINGS, mergeSettings } from "./settings";

test("junk falls back to defaults", () => {
  expect(mergeSettings(null)).toEqual(DEFAULT_SETTINGS);
  expect(mergeSettings({ mode: "weird", splitRatio: "x", recent: [1, "a.md"] })).toEqual({
    ...DEFAULT_SETTINGS,
    recent: ["a.md"],
  });
});

test("valid values are kept", () => {
  expect(mergeSettings({ theme: "light", mode: "edit", splitRatio: 0.3, syncScroll: false })).toEqual({
    ...DEFAULT_SETTINGS,
    theme: "light",
    mode: "edit",
    splitRatio: 0.3,
    syncScroll: false,
  });
});

test("out-of-range ratio is clamped", () => {
  expect(mergeSettings({ splitRatio: 0.95 }).splitRatio).toBe(0.8);
  expect(mergeSettings({ splitRatio: 0.05 }).splitRatio).toBe(0.2);
});

test("recent keeps at most 10", () => {
  const recent = Array.from({ length: 15 }, (_, i) => `f${i}.md`);
  expect(mergeSettings({ recent }).recent).toHaveLength(10);
});
