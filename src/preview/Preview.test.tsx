import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { openExternal } from "../files/fileApi";
import { Preview, SyncScrollToggle } from "./Preview";
import { DEFAULT_SETTINGS } from "../settings/settings";
import { useUi } from "../ui/uiStore";

const files = vi.hoisted(() => ({ allowed: [] as string[][] }));
vi.mock("../files/fileApi", () => ({
  openExternal: vi.fn(async () => {}),
  toAssetUrl: (p: string) => "asset://" + p,
  allowAssetFiles: async (paths: string[]) => {
    files.allowed.push(paths);
  },
}));

test("local images are allowed one by one, then loaded", async () => {
  render(<Preview docKey="1" text={"![](./圖 1.png)\n\n![](./圖 1.png)"} baseDir={"D:\\筆記"} onTopLine={() => {}} />);
  await waitFor(() => expect(document.querySelector("img")?.getAttribute("src")).toBe("asset://D:\\筆記\\圖 1.png"));
  expect(files.allowed).toEqual([["D:\\筆記\\圖 1.png"]]);
});
vi.mock("./mermaid", () => ({ renderMermaidBlocks: vi.fn(async () => {}) }));

const noop = () => {};

test("re-renders 120ms after the last change", () => {
  vi.useFakeTimers();
  const { rerender } = render(<Preview text="# a" baseDir={null} onTopLine={noop} />);
  act(() => vi.advanceTimersByTime(120));
  expect(screen.getByRole("heading")).toHaveTextContent("a");
  rerender(<Preview text="# ab" baseDir={null} onTopLine={noop} />);
  act(() => vi.advanceTimersByTime(100));
  expect(screen.getByRole("heading")).toHaveTextContent(/^a$/);
  rerender(<Preview text="# abc" baseDir={null} onTopLine={noop} />);
  act(() => vi.advanceTimersByTime(100));
  expect(screen.getByRole("heading")).toHaveTextContent(/^a$/);
  act(() => vi.advanceTimersByTime(20));
  expect(screen.getByRole("heading")).toHaveTextContent("abc");
  vi.useRealTimers();
});

test("switching documents renders immediately", () => {
  vi.useFakeTimers();
  const { rerender } = render(<Preview docKey="1" text="# one" baseDir={null} onTopLine={noop} />);
  rerender(<Preview docKey="2" text="# two" baseDir={null} onTopLine={noop} />);
  expect(screen.getByRole("heading")).toHaveTextContent("two");
  vi.useRealTimers();
});

test("external links open in system browser, not in the webview", () => {
  render(<Preview docKey="1" text="[site](https://x.org)" baseDir={null} onTopLine={noop} />);
  const ev = new MouseEvent("click", { bubbles: true, cancelable: true });
  screen.getByRole("link", { name: "site" }).dispatchEvent(ev);
  expect(openExternal).toHaveBeenCalledWith("https://x.org/");
  expect(ev.defaultPrevented).toBe(true);
});

test("sync toggle flips the setting", () => {
  useUi.getState().hydrate(DEFAULT_SETTINGS, true);
  render(<SyncScrollToggle />);
  const sw = screen.getByRole("switch", { name: "同步捲動" });
  expect(sw).toHaveAttribute("aria-checked", "true");
  fireEvent.click(sw);
  expect(useUi.getState().syncScroll).toBe(false);
});
