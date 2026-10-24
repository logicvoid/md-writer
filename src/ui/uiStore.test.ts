import { DEFAULT_SETTINGS } from "../settings/settings";
import { subscribeUiPersistence, useUi } from "./uiStore";

beforeEach(() => {
  useUi.getState().hydrate(DEFAULT_SETTINGS, true);
});

test("hydrate takes saved values and resolves theme", () => {
  useUi.getState().hydrate({ ...DEFAULT_SETTINGS, mode: "edit", splitRatio: 0.3, syncScroll: false }, false);
  const s = useUi.getState();
  expect(s.mode).toBe("edit");
  expect(s.splitRatio).toBe(0.3);
  expect(s.syncScroll).toBe(false);
  expect(s.theme).toBe("light");
  expect(document.documentElement.dataset.theme).toBe("light");
});

test("setSplitRatio clamps", () => {
  useUi.getState().setSplitRatio(0.99);
  expect(useUi.getState().splitRatio).toBe(0.8);
});

test("resetSplit goes back to 50%", () => {
  useUi.getState().setSplitRatio(0.7);
  useUi.getState().resetSplit();
  expect(useUi.getState().splitRatio).toBe(0.5);
});

test("toggleTheme flips and applies to <html>", () => {
  useUi.getState().hydrate({ ...DEFAULT_SETTINGS, theme: "dark" }, false);
  useUi.getState().toggleTheme();
  expect(useUi.getState().theme).toBe("light");
  expect(document.documentElement.dataset.theme).toBe("light");
});

test("persistence receives changed fields only", () => {
  const save = vi.fn();
  const off = subscribeUiPersistence(save);
  useUi.getState().setMode("preview");
  expect(save).toHaveBeenCalledWith({ mode: "preview" });
  useUi.getState().toggleTheme();
  expect(save).toHaveBeenLastCalledWith({ theme: "light" });
  off();
  useUi.getState().setMode("edit");
  expect(save).toHaveBeenCalledTimes(2);
});
