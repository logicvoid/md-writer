import { EditorView, runScopeHandlers } from "@codemirror/view";
import { createEditorState } from "./extensions";

test("Tab inserts two spaces", () => {
  const view = new EditorView({ state: createEditorState("ab") });
  view.dispatch({ selection: { anchor: 1 } });
  runScopeHandlers(view, new KeyboardEvent("keydown", { key: "Tab" }), "editor");
  expect(view.state.doc.toString()).toBe("a  b");
  view.destroy();
});

test("typing a quote or bracket does not auto-close", () => {
  const view = new EditorView({ state: createEditorState("") });
  view.dispatch(view.state.replaceSelection("「"));
  view.dispatch(view.state.replaceSelection("("));
  expect(view.state.doc.toString()).toBe("「(");
  view.destroy();
});

test("CRLF input is normalized to LF lines", () => {
  const s = createEditorState("a\r\nb");
  expect(s.doc.lines).toBe(2);
  expect(s.doc.toString()).toBe("a\nb");
});

test("undo history is enabled", async () => {
  const { undo } = await import("@codemirror/commands");
  const view = new EditorView({ state: createEditorState("x") });
  view.dispatch({ changes: { from: 1, insert: "y" } });
  undo(view);
  expect(view.state.doc.toString()).toBe("x");
  view.destroy();
});
