# Tasks

## 1. Selection and active-line styling

- [x] 1.1 In `src/editor/cmTheme.ts`, give `.cm-selectionBackground` a visible color derived from `--amber` for the focused state and a weaker one for the unfocused state; verify by selecting a word in the running app (`npm run tauri dev`) in both states
- [x] 1.2 Make `.cm-activeLine` translucent so the selection shows through on the cursor's line; verify that a drag-selected word on the clicked line is visibly highlighted and that a plain click still shows the active-line background
- [x] 1.3 Add an explicit `.cm-selectionMatch` style weaker than the selection; verify that selecting a repeated word shows the selection as the strongest highlight and the other occurrences as subtler
- [x] 1.4 Add a test that the theme defines selection, unfocused-selection and selection-match rules, following the pattern in `src/editor/extensions.test.ts`; verify `npm test` passes

## 2. Visual check in both themes

- [x] 2.1 In the light theme, check single-line, multi-line, unfocused (focus in the search box) and repeated-word selections against the scenarios in `specs/editor-selection/spec.md`
- [x] 2.2 Repeat the same checks in the dark theme; if translucent amber is not clear enough in either theme, add dedicated tokens to `src/theme/tokens.css` and re-check both
