import type { Theme } from "../theme/theme";
import { useUi } from "../ui/uiStore";

const OPTIONS: { id: Theme; label: string; icon: React.JSX.Element }[] = [
  {
    id: "light",
    label: "淺色",
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
      </svg>
    ),
  },
  {
    id: "dark",
    label: "暗色",
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6z" />
      </svg>
    ),
  },
];

export function ThemeToggle() {
  const theme = useUi((s) => s.theme);
  const toggleTheme = useUi((s) => s.toggleTheme);
  return (
    <div className="theme" role="radiogroup" aria-label="外觀">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          className={o.id === theme ? "on" : undefined}
          role="radio"
          aria-checked={o.id === theme}
          aria-label={`${o.label} Ctrl+Shift+L`}
          title={`${o.label}（Ctrl+Shift+L）`}
          onClick={() => o.id !== theme && toggleTheme()}
        >
          {o.icon}
        </button>
      ))}
    </div>
  );
}
