import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEFAULT_SETTINGS } from "../settings/settings";
import { useUi } from "../ui/uiStore";
import { ModeSwitch } from "./ModeSwitch";

beforeEach(() => useUi.getState().hydrate(DEFAULT_SETTINGS, true));

test("mode buttons are a radiogroup reflecting the store", () => {
  render(<ModeSwitch />);
  const radios = screen.getAllByRole("radio");
  expect(radios.map((r) => r.getAttribute("aria-label"))).toEqual([
    "編輯兼預覽 Ctrl+1",
    "僅編輯 Ctrl+2",
    "僅預覽 Ctrl+3",
  ]);
  expect(radios[0]).toHaveAttribute("aria-checked", "true");
  expect(radios[1]).toHaveAttribute("aria-checked", "false");
});

test("click and arrow keys change mode", async () => {
  render(<ModeSwitch />);
  await userEvent.click(screen.getByRole("radio", { name: /僅預覽/ }));
  expect(useUi.getState().mode).toBe("preview");
  await userEvent.keyboard("{ArrowLeft}");
  expect(useUi.getState().mode).toBe("edit");
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  expect(useUi.getState().mode).toBe("split");
});

test("tooltip appears after 400ms hover", () => {
  vi.useFakeTimers();
  render(<ModeSwitch />);
  fireEvent.mouseEnter(screen.getByRole("radio", { name: /僅編輯/ }));
  act(() => vi.advanceTimersByTime(399));
  expect(screen.queryByRole("tooltip")).toBeNull();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByRole("tooltip")).toHaveTextContent("僅編輯Ctrl+2");
  fireEvent.mouseLeave(screen.getByRole("radio", { name: /僅編輯/ }));
  expect(screen.queryByRole("tooltip")).toBeNull();
  vi.useRealTimers();
});
