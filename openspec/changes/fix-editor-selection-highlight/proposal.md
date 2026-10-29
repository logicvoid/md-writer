# Proposal

## Why

In the editor, dragging the mouse across text does not visibly highlight the selected text. Only the other occurrences of the same text are highlighted. The selection color (`--amber-dim`) has very low contrast against the editor background, and the active-line background is painted above the selection layer, hiding it on the cursor's line. The other occurrences use CodeMirror's default `.cm-selectionMatch` color, so they look more prominent than the real selection. Users cannot tell what they have selected.

## What Changes

- Give the editor selection a clearly visible background in both light and dark themes, with a distinct (dimmer) color when the editor is unfocused.
- Make the active-line background not hide the selection on the cursor's line.
- Style `.cm-selectionMatch` explicitly so matching occurrences are visibly weaker than the main selection.
- No change to selection behavior (mouse, keyboard, search), key bindings, or the preview pane.

## Capabilities

### New Capabilities
- `editor-selection`: how the editor visually presents the current selection, the active line, and other occurrences of the selected text.

### Modified Capabilities
<!-- None: the project has no existing specs. -->

## Impact

- Code: `src/editor/cmTheme.ts` only (theme styles); possibly new color tokens in `src/theme/tokens.css` if the existing ones cannot express the needed values.
- No new dependencies, no API changes, no Rust/Tauri changes.
- Must be checked visually in both light and dark themes.
