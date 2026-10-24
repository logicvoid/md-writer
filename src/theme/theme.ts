export type Theme = "dark" | "light";

export function resolveInitialTheme(saved: Theme | null, systemDark: boolean): Theme {
  return saved ?? (systemDark ? "dark" : "light");
}

export function applyTheme(t: Theme): void {
  document.documentElement.dataset.theme = t;
}
