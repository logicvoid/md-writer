import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTabs } from "./tabsStore";
import { TabBar } from "./TabBar";

const actions = vi.hoisted(() => ({ closeTab: vi.fn(), newFile: vi.fn() }));
vi.mock("../files/fileActions", () => ({
  closeTab: (id: string) => actions.closeTab(id),
  newFile: () => actions.newFile(),
}));

function openTab(path: string, dirty = false): string {
  const id = useTabs.getState().openDoc(path, { content: "x", hasBom: false, lineEnding: "lf" });
  if (dirty) {
    const t = useTabs.getState().tabs.find((x) => x.id === id)!;
    useTabs.getState().updateState(id, t.state.update({ changes: { from: 1, insert: "y" } }).state);
  }
  return id;
}

beforeEach(() => {
  actions.closeTab = vi.fn();
  actions.newFile = vi.fn();
  useTabs.setState({ tabs: [], activeId: null, untitledCounter: 0 });
});

test("tabs render with active state", () => {
  openTab("D:\\a.md");
  openTab("D:\\b.md");
  render(<TabBar />);
  expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(
    expect.arrayContaining([expect.stringContaining("a.md"), expect.stringContaining("b.md")]),
  );
  expect(screen.getByRole("tab", { name: /b\.md/ })).toHaveAttribute("aria-selected", "true");
});

test("dirty tab shows dot; hover shows close", async () => {
  openTab("D:\\週報.md", true);
  render(<TabBar />);
  const tab = screen.getByRole("tab", { name: /週報\.md/ });
  expect(within(tab).getByTestId("dirty-dot")).toBeInTheDocument();
  await userEvent.hover(tab);
  expect(within(tab).getByRole("button", { name: "關閉" })).toBeInTheDocument();
  expect(within(tab).queryByTestId("dirty-dot")).toBeNull();
});

test("clicking a tab activates it, close button closes", async () => {
  const a = openTab("D:\\a.md");
  openTab("D:\\b.md");
  render(<TabBar />);
  await userEvent.click(screen.getByRole("tab", { name: /a\.md/ }));
  expect(useTabs.getState().activeId).toBe(a);
  await userEvent.click(within(screen.getByRole("tab", { name: /a\.md/ })).getByRole("button", { name: "關閉" }));
  expect(actions.closeTab).toHaveBeenCalledWith(a);
});

test("middle click closes", () => {
  const id = openTab("D:\\a.md");
  render(<TabBar />);
  fireEvent(screen.getByRole("tab", { name: /a\.md/ }), new MouseEvent("auxclick", { button: 1, bubbles: true }));
  expect(actions.closeTab).toHaveBeenCalledWith(id);
});

test("+ button creates untitled", async () => {
  render(<TabBar />);
  await userEvent.click(screen.getByRole("button", { name: "新增檔案" }));
  expect(actions.newFile).toHaveBeenCalled();
});
