import { defaultKeymap, history, historyKeymap, indentLess, indentMore } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { indentUnit } from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { highlightSelectionMatches, openSearchPanel, search, searchKeymap } from "@codemirror/search";
import { EditorState } from "@codemirror/state";
import type { Command } from "@codemirror/view";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { cmTheme } from "./cmTheme";

/** Tab inserts two spaces at a caret; with a selection it indents the selected lines. */
const tabKey: Command = (view) => {
  if (view.state.selection.ranges.some((r) => !r.empty)) return indentMore(view);
  view.dispatch(view.state.replaceSelection("  "), { scrollIntoView: true, userEvent: "input" });
  return true;
};

// Deliberately no closeBrackets: auto-pairing misfires when typing Chinese punctuation.
const extensions = [
  lineNumbers(),
  highlightActiveLineGutter(),
  highlightActiveLine(),
  drawSelection(),
  history(),
  search({ top: true }),
  highlightSelectionMatches(),
  markdown({ base: markdownLanguage, codeLanguages: languages }),
  indentUnit.of("  "),
  EditorState.tabSize.of(2),
  EditorView.lineWrapping,
  keymap.of([
    { key: "Tab", run: tabKey, shift: indentLess },
    { key: "Mod-h", run: openSearchPanel },
    ...searchKeymap,
    ...historyKeymap,
    ...defaultKeymap,
  ]),
  cmTheme,
];

export function createEditorState(text: string): EditorState {
  return EditorState.create({ doc: text, extensions });
}
