import type { StateEffect } from "@codemirror/state";

/** The part of EditorView this module needs. */
export interface Snapshotting {
  scrollSnapshot(): StateEffect<unknown>;
  dispatch(spec: { effects: StateEffect<unknown> }): void;
}

// Per-tab scroll positions as CodeMirror snapshots (anchored to a document
// position, so they survive line wrapping and an estimated height map).
// Module-level so they outlive the editor being unmounted in preview-only mode.
const memory = new Map<string, StateEffect<unknown>>();

export function rememberScroll(key: string, view: Snapshotting): void {
  memory.set(key, view.scrollSnapshot());
}

export function restoreScroll(key: string, view: Snapshotting): boolean {
  const snapshot = memory.get(key);
  if (!snapshot) return false;
  view.dispatch({ effects: snapshot });
  return true;
}

export function forgetScroll(key: string): void {
  memory.delete(key);
}
