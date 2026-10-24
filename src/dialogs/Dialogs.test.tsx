import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { confirmSave, showError, useDialogs } from "./dialogStore";
import { Dialogs } from "./Dialogs";

beforeEach(() => useDialogs.setState({ queue: [] }));

test("confirm dialog text, button order and default focus", async () => {
  render(<Dialogs />);
  let p!: Promise<string>;
  act(() => {
    p = confirmSave("週報.md");
  });
  const dialog = await screen.findByRole("dialog");
  expect(dialog).toHaveTextContent("要儲存「週報.md」的變更嗎？");
  expect(dialog).toHaveTextContent("不儲存的話，這次的修改會遺失。");
  expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["儲存", "不儲存", "取消"]);
  expect(screen.getByRole("button", { name: "儲存" })).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect(p).resolves.toBe("save");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("Escape cancels", async () => {
  render(<Dialogs />);
  let p!: Promise<string>;
  act(() => {
    p = confirmSave("a.md");
  });
  await screen.findByRole("dialog");
  await userEvent.keyboard("{Escape}");
  await expect(p).resolves.toBe("cancel");
});

test("clicking 不儲存 discards", async () => {
  render(<Dialogs />);
  let p!: Promise<string>;
  act(() => {
    p = confirmSave("a.md");
  });
  await userEvent.click(await screen.findByRole("button", { name: "不儲存" }));
  await expect(p).resolves.toBe("discard");
});

test("Tab keeps focus inside the dialog", async () => {
  render(
    <>
      <button>outside</button>
      <Dialogs />
    </>,
  );
  act(() => {
    void confirmSave("a.md");
  });
  const dialog = await screen.findByRole("dialog");
  for (let i = 0; i < 4; i++) {
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  }
  await userEvent.tab({ shift: true });
  expect(dialog).toContainElement(document.activeElement as HTMLElement);
});

test("second dialog waits for the first", async () => {
  render(<Dialogs />);
  let first!: Promise<void>;
  let second!: Promise<string>;
  act(() => {
    first = showError("無法開啟「a.md」：找不到檔案或資料夾");
    second = confirmSave("b.md");
  });
  expect(await screen.findByRole("dialog")).toHaveTextContent("無法開啟「a.md」：找不到檔案或資料夾");
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: "確定" }));
  await first;
  expect(await screen.findByRole("dialog")).toHaveTextContent("要儲存「b.md」的變更嗎？");
  await userEvent.keyboard("{Escape}");
  await expect(second).resolves.toBe("cancel");
});
