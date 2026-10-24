import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTabs } from "../tabs/tabsStore";
import { useRecent } from "./recent";
import { RecentMenu } from "./RecentMenu";

const actions = vi.hoisted(() => ({ openRecent: vi.fn() }));
vi.mock("./fileActions", () => ({ openRecent: (p: string) => actions.openRecent(p) }));

beforeEach(() => {
  actions.openRecent = vi.fn();
  useTabs.setState({ tabs: [], activeId: null, untitledCounter: 0 });
  useRecent.setState({ recent: [] });
});

test("button names the most recent file other than the active tab", () => {
  const { rerender } = render(<RecentMenu />);
  expect(screen.getByRole("button", { name: /最近開啟/ })).toBeInTheDocument();
  useTabs.getState().openDoc("D:\\notes\\週報.md", { content: "", hasBom: false, lineEnding: "lf" });
  useRecent.setState({ recent: ["D:\\notes\\週報.md"] });
  rerender(<RecentMenu />);
  expect(screen.getByRole("button", { name: /最近開啟/ })).toBeInTheDocument();
  useRecent.setState({ recent: ["d:/notes/週報.md", "D:\\notes\\設計筆記.md"] });
  rerender(<RecentMenu />);
  expect(screen.getByRole("button", { name: "最近：設計筆記.md" })).toBeInTheDocument();
});

test("recent menu lists name and folder, opens, has clear", async () => {
  useRecent.setState({ recent: ["D:\\notes\\週報.md"] });
  render(<RecentMenu />);
  await userEvent.click(screen.getByRole("button", { name: /最近/ }));
  const item = screen.getByRole("menuitem", { name: /週報\.md/ });
  expect(item).toHaveTextContent("D:\\notes");
  expect(screen.getByRole("menuitem", { name: "清除清單" })).toBeInTheDocument();
  await userEvent.click(item);
  expect(actions.openRecent).toHaveBeenCalledWith("D:\\notes\\週報.md");
  expect(screen.queryByRole("menu")).toBeNull();
});

test("clear empties the list", async () => {
  useRecent.setState({ recent: ["D:\\a.md"] });
  render(<RecentMenu />);
  await userEvent.click(screen.getByRole("button", { name: /最近/ }));
  await userEvent.click(screen.getByRole("menuitem", { name: "清除清單" }));
  expect(useRecent.getState().recent).toEqual([]);
});

test("empty list message and Escape closes", async () => {
  render(<RecentMenu />);
  await userEvent.click(screen.getByRole("button", { name: /最近/ }));
  expect(screen.getByRole("menu")).toHaveTextContent("還沒有最近開啟的檔案");
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
});
