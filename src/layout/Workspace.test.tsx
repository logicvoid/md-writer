import { act, fireEvent, render, screen } from "@testing-library/react";
import { DEFAULT_SETTINGS } from "../settings/settings";
import { useUi } from "../ui/uiStore";
import { Workspace } from "./Workspace";

const ws = () => (
  <Workspace
    tabBar={<div>TABS</div>}
    editor={<div>ED</div>}
    preview={<div>PV</div>}
    previewHeaderExtra={<span>EXTRA</span>}
  />
);

beforeEach(() => useUi.getState().hydrate(DEFAULT_SETTINGS, true));

test("split mode shows both panes, tab bar in editor pane", () => {
  render(ws());
  expect(screen.getByTestId("editor-pane")).toContainElement(screen.getByText("TABS"));
  expect(screen.getByText("PV")).toBeInTheDocument();
  expect(screen.getByText("預覽")).toBeInTheDocument();
  expect(screen.getByText("EXTRA")).toBeInTheDocument();
});

test("edit mode does not mount preview, preview mode moves tab bar", () => {
  useUi.getState().setMode("edit");
  render(ws());
  expect(screen.queryByText("PV")).toBeNull();
  expect(screen.queryByRole("separator")).toBeNull();
  act(() => useUi.getState().setMode("preview"));
  expect(screen.queryByText("ED")).toBeNull();
  expect(screen.getByTestId("preview-pane")).toContainElement(screen.getByText("TABS"));
  // Nothing to sync with when the editor is hidden.
  expect(screen.queryByText("EXTRA")).toBeNull();
});

test("left pane width follows the ratio", () => {
  useUi.getState().setSplitRatio(0.3);
  render(ws());
  expect(screen.getByTestId("editor-pane").style.width).toBe("30%");
});

test("dragging splitter updates ratio live; double-click resets", () => {
  render(ws());
  const work = screen.getByTestId("work");
  vi.spyOn(work, "getBoundingClientRect").mockReturnValue({ left: 0, width: 1000 } as DOMRect);
  const sp = screen.getByRole("separator");
  fireEvent.pointerDown(sp, { clientX: 520, pointerId: 1 });
  fireEvent.pointerMove(sp, { clientX: 700, pointerId: 1 });
  expect(useUi.getState().splitRatio).toBeCloseTo(0.7);
  fireEvent.pointerUp(sp, { pointerId: 1 });
  fireEvent.pointerMove(sp, { clientX: 300, pointerId: 1 });
  expect(useUi.getState().splitRatio).toBeCloseTo(0.7);
  fireEvent.doubleClick(sp);
  expect(useUi.getState().splitRatio).toBe(0.5);
});
