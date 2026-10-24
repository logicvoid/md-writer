type Handler = () => void;

/** "Ctrl+Shift+S" style name for a key event; single characters are upper-cased. */
function comboOf(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
  if (e.shiftKey) parts.push("Shift");
  if (e.altKey) parts.push("Alt");
  parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
  return parts.join("+");
}

/** Binds app-wide shortcuts (capture phase, so they win over the editor). Returns an unbind function. */
export function registerShortcuts(map: Record<string, Handler>): () => void {
  const onKey = (e: KeyboardEvent) => {
    const fn = map[comboOf(e)];
    if (!fn) return;
    e.preventDefault();
    e.stopPropagation();
    fn();
  };
  window.addEventListener("keydown", onKey, true);
  return () => window.removeEventListener("keydown", onKey, true);
}

const RELOAD = new Set(["F5", "Ctrl+F5", "Shift+F5", "Ctrl+R", "Ctrl+Shift+R"]);

/**
 * WebView2 reloads the page on F5 / Ctrl+R even in release builds, which would
 * drop every unsaved tab without asking. Swallow those keys.
 */
export function blockReloadKeys(): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (RELOAD.has(comboOf(e))) e.preventDefault();
  };
  window.addEventListener("keydown", onKey, true);
  return () => window.removeEventListener("keydown", onKey, true);
}
