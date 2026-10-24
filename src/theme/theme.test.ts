import { applyTheme, resolveInitialTheme } from "./theme";

test("saved choice wins over system", () => {
  expect(resolveInitialTheme("light", true)).toBe("light");
});

test("no saved choice follows system", () => {
  expect(resolveInitialTheme(null, true)).toBe("dark");
  expect(resolveInitialTheme(null, false)).toBe("light");
});

test("applyTheme sets data-theme on <html>", () => {
  applyTheme("light");
  expect(document.documentElement.dataset.theme).toBe("light");
});
