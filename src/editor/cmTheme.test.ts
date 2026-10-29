import { EditorView } from "@codemirror/view";
import { createEditorState } from "./extensions";

/** Everything style-mod injected for the mounted view, as one string. */
function injectedCss(): string {
  const sheets = [...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText));
  const tags = [...document.querySelectorAll("style")].map((s) => s.textContent ?? "");
  return [...sheets, ...tags].join("\n");
}

/** Declarations of every rule whose selector list contains `selector`, joined. */
function ruleFor(css: string, selector: string): string {
  const out: string[] = [];
  for (let at = css.indexOf(selector); at >= 0; at = css.indexOf(selector, at + 1)) {
    const open = css.indexOf("{", at);
    out.push(css.slice(open + 1, css.indexOf("}", open)));
  }
  return out.join(" ");
}

function withView(text: string, fn: () => void) {
  const host = document.body.appendChild(document.createElement("div"));
  const view = new EditorView({ state: createEditorState(text), parent: host });
  try {
    fn();
  } finally {
    view.destroy();
    host.remove();
  }
}

test("theme styles the selection, the unfocused selection and selection matches", () => {
  withView("abc abc", () => {
    const css = injectedCss();
    expect(ruleFor(css, ".cm-selectionBackground")).toMatch(/--amber/);
    expect(ruleFor(css, ".cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground")).toMatch(/--amber/);
    expect(ruleFor(css, ".cm-selectionMatch")).toMatch(/--amber/);
  });
});

test("active line background is translucent so the selection shows through", () => {
  withView("abc", () => {
    expect(ruleFor(injectedCss(), ".cm-activeLine")).toMatch(/transparent/);
  });
});
