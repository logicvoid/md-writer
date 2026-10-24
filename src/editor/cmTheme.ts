import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

// Everything references CSS variables, so switching data-theme recolors the
// editor without rebuilding its state. Colors mirror .t-* in b2.html.

const base = EditorView.theme({
  "&": { height: "100%", backgroundColor: "var(--bg-2)", color: "var(--tx)", fontSize: "15px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.7", overflow: "auto" },
  ".cm-content": { padding: "12px 0", caretColor: "var(--amber)" },
  ".cm-line": { padding: "0 24px 0 0" },
  ".cm-gutters": { backgroundColor: "var(--bg-2)", color: "var(--no)", border: "none" },
  ".cm-lineNumbers .cm-gutterElement": { minWidth: "50px", padding: "0 18px 0 0", textAlign: "right" },
  ".cm-activeLine": { backgroundColor: "var(--cur)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--cur)", color: "var(--amber-tx)" },
  ".cm-cursor, .cm-dropCursor": { borderLeft: "2px solid var(--amber)" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection":
    { backgroundColor: "var(--amber-dim)" },
  ".cm-searchMatch": { backgroundColor: "var(--amber-dim)", outline: "1px solid var(--amber)" },
  ".cm-panels": { backgroundColor: "var(--bg)", color: "var(--tx)", borderColor: "var(--line)" },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid var(--line)" },
  ".cm-panel.cm-search": { padding: "6px 10px", fontFamily: "var(--ui)", fontSize: "12.5px" },
  ".cm-panel.cm-search input, .cm-panel.cm-search button": {
    fontFamily: "var(--ui)", fontSize: "12.5px", color: "var(--tx)", backgroundColor: "var(--bg-2)",
    border: "1px solid var(--line)", borderRadius: "5px", padding: "2px 8px",
  },
  ".cm-panel.cm-search label": { color: "var(--tx-2)" },
  ".cm-textfield": { backgroundColor: "var(--bg-2)" },
});

const md = HighlightStyle.define([
  // Table headers carry the generic heading tag: bold text only. Amber is for real headings.
  { tag: t.heading, color: "var(--tx-strong)", fontWeight: "700" },
  { tag: [t.heading1, t.heading2, t.heading3, t.heading4, t.heading5, t.heading6], color: "var(--amber-tx)", fontWeight: "700" },
  { tag: t.strong, color: "var(--tx-strong)", fontWeight: "700" },
  { tag: t.emphasis, color: "var(--em)", fontStyle: "italic" },
  { tag: t.strikethrough, textDecoration: "line-through" },
  { tag: t.quote, color: "var(--sage)" },
  { tag: [t.link, t.url], color: "var(--blue)" },
  { tag: t.monospace, color: "var(--code)" },
  { tag: [t.keyword, t.modifier], color: "var(--amber-tx)" },
  { tag: [t.string, t.typeName, t.className], color: "var(--sage)" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--blue)" },
  { tag: [t.comment, t.attributeName], color: "var(--mark)" },
  { tag: [t.number, t.bool], color: "var(--em)" },
  // Last, so md marks (#, **, >, -) stay dim inside headings and strong text.
  { tag: [t.processingInstruction, t.meta, t.punctuation, t.contentSeparator], color: "var(--mark)", fontWeight: "400", fontStyle: "normal" },
]);

export const cmTheme = [base, syntaxHighlighting(md)];
