import { blockReloadKeys, registerShortcuts } from "./shortcuts";

test("reload keys are swallowed so unsaved tabs can't be lost to a page reload", () => {
  const off = blockReloadKeys();
  for (const init of [
    { key: "F5" },
    { key: "F5", ctrlKey: true },
    { key: "F5", shiftKey: true },
    { key: "r", ctrlKey: true },
    { key: "R", ctrlKey: true, shiftKey: true },
  ]) {
    expect(press(init).defaultPrevented).toBe(true);
  }
  expect(press({ key: "r" }).defaultPrevented).toBe(false);
  off();
  expect(press({ key: "F5" }).defaultPrevented).toBe(false);
});

function press(init: KeyboardEventInit) {
  const ev = new KeyboardEvent("keydown", { cancelable: true, bubbles: true, ...init });
  window.dispatchEvent(ev);
  return ev;
}

test("Ctrl+2 fires and prevents default", () => {
  const fn = vi.fn();
  const off = registerShortcuts({ "Ctrl+2": fn });
  const ev = press({ key: "2", ctrlKey: true });
  expect(fn).toHaveBeenCalledTimes(1);
  expect(ev.defaultPrevented).toBe(true);
  off();
});

test("modifiers must match exactly", () => {
  const save = vi.fn();
  const saveAs = vi.fn();
  const off = registerShortcuts({ "Ctrl+S": save, "Ctrl+Shift+S": saveAs });
  press({ key: "S", ctrlKey: true, shiftKey: true });
  expect(saveAs).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
  press({ key: "s", ctrlKey: true });
  expect(save).toHaveBeenCalledTimes(1);
  off();
});

test("Ctrl+Tab and unregister", () => {
  const fn = vi.fn();
  const off = registerShortcuts({ "Ctrl+Tab": fn });
  press({ key: "Tab", ctrlKey: true });
  off();
  press({ key: "Tab", ctrlKey: true });
  expect(fn).toHaveBeenCalledTimes(1);
});

test("unbound keys are left alone", () => {
  const off = registerShortcuts({ "Ctrl+1": () => {} });
  expect(press({ key: "f", ctrlKey: true }).defaultPrevented).toBe(false);
  off();
});
