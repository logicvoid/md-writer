import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEFAULT_SETTINGS } from "../settings/settings";
import { useUi } from "../ui/uiStore";
import { TopBar } from "./TopBar";

beforeEach(() => useUi.getState().hydrate(DEFAULT_SETTINGS, true));

test("without a document, save and mode switch are disabled", async () => {
  const onSave = vi.fn();
  render(<TopBar hasDocument={false} onOpen={() => {}} onSave={onSave} recentSlot={null} />);
  expect(screen.getByRole("button", { name: "儲存" })).toBeDisabled();
  for (const r of screen.getAllByRole("radio", { name: /Ctrl\+[123]/ })) expect(r).toBeDisabled();
  expect(screen.getByRole("button", { name: "開啟檔案" })).toBeEnabled();
});

test("with a document, save works", async () => {
  const onSave = vi.fn();
  render(<TopBar hasDocument onOpen={() => {}} onSave={onSave} recentSlot={null} />);
  await userEvent.click(screen.getByRole("button", { name: "儲存" }));
  expect(onSave).toHaveBeenCalled();
});
