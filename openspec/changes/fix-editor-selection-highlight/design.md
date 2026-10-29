# Design

## Context

The editor is CodeMirror 6 with `drawSelection()`, so the selection is painted in its own layer beneath the text, not by the browser. `src/editor/cmTheme.ts` colors it with `--amber-dim`, which is nearly the same color as the active-line background `--cur` in both themes. `.cm-activeLine` is painted on the line element, above the selection layer, so it covers the selection on the cursor's line. `highlightSelectionMatches()` is enabled and its `.cm-selectionMatch` has no custom style, so it uses CodeMirror's default color. See proposal.md - Why.

## Goals / Non-Goals

**Goals:**
- A selection that is obvious in both themes, focused or not.
- Selection visible on the active line.
- Match highlights that are secondary to the selection.

**Non-Goals:**
- Changing selection behavior, key bindings, or search.
- Touching the preview pane's `::selection`.
- Restyling the active line beyond what is needed to not hide the selection.

## Decisions

- **Make the active-line background semi-transparent rather than reordering layers.** CodeMirror owns the layer order, and the selection layer sits below the content by design. A translucent `.cm-activeLine` lets the selection show through without fighting the library. Alternative: draw the selection above the text with a translucent color. Rejected: it tints the glyphs and goes against `drawSelection`'s model.
- **Derive selection colors from the existing `--amber` token with alpha, instead of adding new tokens.** The accent already adapts per theme. Separate focused and unfocused alphas cover the two states. Alternative: new `--sel` / `--sel-blur` tokens in `tokens.css`. Use this only if the translucent amber cannot reach enough contrast in one of the themes.
- **Style `.cm-selectionMatch` explicitly**, lighter than the focused selection, so the hierarchy is selection > matches > active line.
- Exact alpha values are tuned visually in both themes during apply; they are not part of the spec.

## Risks / Trade-offs

- [Translucent amber over white may look washed out] → check in both themes and adjust alpha, or fall back to dedicated tokens.
- [A translucent active line changes its apparent color slightly] → pick the base color so it still reads as a subtle highlight over `--bg-2`.
- [CodeMirror's base theme rules have higher specificity than a plain selector] → keep the existing selector shape in `cmTheme.ts` that already overrides them, and confirm in the running app.
