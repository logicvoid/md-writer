import type { Theme } from "../theme/theme";

type Mermaid = typeof import("mermaid").default;

const MAX_CACHE = 100;
// theme + NUL + source → rendered SVG. Map keeps insertion order, so the first key is the oldest.
const cache = new Map<string, string>();
// What each placeholder currently shows, so reused preview blocks are left alone.
const shown = new WeakMap<Element, string>();
let mermaidPromise: Promise<Mermaid> | null = null;
let initializedFor: Theme | null = null;
let seq = 0;

// Token colors (tokens.css) as literal values: mermaid cannot read CSS variables.
const THEME_VARS: Record<Theme, Record<string, string>> = {
  dark: {
    primaryColor: "#1d1f23", primaryBorderColor: "#e6a23c", primaryTextColor: "#e4e2dc",
    lineColor: "#8e8d86", background: "#16171a", fontFamily: "Segoe UI, Microsoft JhengHei UI, sans-serif",
  },
  light: {
    primaryColor: "#ffffff", primaryBorderColor: "#d8942f", primaryTextColor: "#1f2023",
    lineColor: "#6b6a64", background: "#f3f2ee", fontFamily: "Segoe UI, Microsoft JhengHei UI, sans-serif",
  },
};

function loadMermaid(): Promise<Mermaid> {
  mermaidPromise ??= import("mermaid").then((m) => m.default);
  return mermaidPromise;
}

function remember(key: string, svg: string) {
  cache.set(key, svg);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value!);
}

function showError(el: Element, err: unknown) {
  const box = document.createElement("div");
  box.className = "mermaid-error";
  box.textContent = `Mermaid 語法錯誤：${err instanceof Error ? err.message : String(err)}`;
  el.replaceChildren(box);
}

/** Renders every .mermaid-block under root. Unchanged diagrams come from cache, so typing doesn't flicker. */
export async function renderMermaidBlocks(root: HTMLElement, theme: Theme): Promise<void> {
  const blocks = [...root.querySelectorAll<HTMLElement>(".mermaid-block")];
  if (!blocks.length) return;

  const pending: { el: HTMLElement; source: string; key: string }[] = [];
  for (const el of blocks) {
    const source = decodeURIComponent(el.dataset.source ?? "");
    const key = `${theme}\u0000${source}`;
    if (shown.get(el) === key) continue;
    const hit = cache.get(key);
    if (hit !== undefined) {
      el.innerHTML = hit;
      shown.set(el, key);
    } else pending.push({ el, source, key });
  }
  if (!pending.length) return;

  const mermaid = await loadMermaid();
  if (initializedFor !== theme) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      // Only the "base" theme honours themeVariables.
      theme: "base",
      themeVariables: { ...THEME_VARS[theme], darkMode: theme === "dark" },
    });
    initializedFor = theme;
  }

  for (const { el, source, key } of pending) {
    const id = `mmd-${++seq}`;
    try {
      const { svg } = await mermaid.render(id, source);
      remember(key, svg);
      el.innerHTML = svg;
      shown.set(el, key);
    } catch (err) {
      showError(el, err);
      // On a parse error mermaid leaves its temporary container in <body>.
      document.getElementById(`d${id}`)?.remove();
    }
  }
}

export function __resetMermaidCache(): void {
  cache.clear();
  initializedFor = null;
}
