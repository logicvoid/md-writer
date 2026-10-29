# Spec Delta

## Purpose

Defines how the editor visually presents the current text selection, the active line, and other occurrences of the selected text, so users can always see what they have selected.

## ADDED Requirements

### Requirement: Selection is visibly highlighted
The editor SHALL draw a clearly visible background behind the selected text in both the light and dark themes, including when the selection lies on the line that contains the cursor.

#### Scenario: Drag-select a word on the cursor line
- **WHEN** the user drags the mouse across a word in the line they just clicked
- **THEN** that word shows a selection background that is clearly distinguishable from both the editor background and the active-line background

#### Scenario: Multi-line selection
- **WHEN** the user selects text spanning several lines
- **THEN** every selected character on every line, including the cursor's line, shows the selection background

#### Scenario: Both themes
- **WHEN** the user selects text in the light theme and then in the dark theme
- **THEN** the selection is clearly visible in each

### Requirement: Unfocused selection stays visible but quieter
The editor SHALL keep showing the selection when it loses focus, using a visibly weaker background than the focused selection.

#### Scenario: Focus moves to the search panel
- **WHEN** text is selected and the user moves focus to another control such as the search box
- **THEN** the selection remains visible with a weaker background than when the editor had focus

### Requirement: Other occurrences are weaker than the selection
The editor SHALL highlight other occurrences of the selected text with a background that is visibly weaker than the main selection's background.

#### Scenario: Select a word that appears elsewhere
- **WHEN** the user selects a word that also appears in other places in the document
- **THEN** the selected word is the most prominent highlight and the other occurrences are highlighted more subtly

### Requirement: Active line remains identifiable
The editor SHALL continue to mark the line containing the cursor with a distinct background while no text is selected.

#### Scenario: Click to place the cursor
- **WHEN** the user clicks a position in the editor
- **THEN** the line containing the cursor shows the active-line background
