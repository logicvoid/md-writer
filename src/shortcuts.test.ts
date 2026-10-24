import { registerShortcuts } from "./shortcuts";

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
