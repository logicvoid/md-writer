import { StateEffect } from "@codemirror/state";
import { forgetScroll, rememberScroll, restoreScroll } from "./scrollMemory";

function fakeView(label: string) {
  const snapshot = StateEffect.define<string>().of(label);
  return { snapshot, scrollSnapshot: () => snapshot, dispatch: vi.fn() };
}

test("restoring a remembered tab dispatches its own snapshot", () => {
  const a = fakeView("a");
  rememberScroll("tab-a", a);
  const target = fakeView("now");
  expect(restoreScroll("tab-a", target)).toBe(true);
  expect(target.dispatch).toHaveBeenCalledWith({ effects: a.snapshot });
});

test("a tab never seen before has nothing to restore", () => {
  const v = fakeView("x");
  expect(restoreScroll("never", v)).toBe(false);
  expect(v.dispatch).not.toHaveBeenCalled();
});

test("forgetScroll drops the entry", () => {
  rememberScroll("tab-b", fakeView("b"));
  forgetScroll("tab-b");
  expect(restoreScroll("tab-b", fakeView("y"))).toBe(false);
});
