import { useTabs } from "../tabs/tabsStore";
import { installUnloadGuard } from "./unloadGuard";

function fireBeforeUnload() {
  const ev = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(ev);
  return ev;
}

beforeEach(() => useTabs.setState({ tabs: [], activeId: null, untitledCounter: 0 }));

test("leaving the page is blocked while any tab has unsaved changes", () => {
  const off = installUnloadGuard();
  const id = useTabs.getState().openDoc("a.md", { content: "x", hasBom: false, lineEnding: "lf" });
  expect(fireBeforeUnload().defaultPrevented).toBe(false);
  const t = useTabs.getState().tabs[0];
  useTabs.getState().updateState(id, t.state.update({ changes: { from: 1, insert: "y" } }).state);
  expect(fireBeforeUnload().defaultPrevented).toBe(true);
  off();
  expect(fireBeforeUnload().defaultPrevented).toBe(false);
});
