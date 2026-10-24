import { useRef } from "react";
import type { ViewMode } from "../settings/settings";
import { useUi } from "../ui/uiStore";
import { MODE_ICONS } from "./modeIcons";
import { Tooltip, useHoverIntent } from "./Tooltip";

export const MODES: { id: ViewMode; label: string; shortcut: string }[] = [
  { id: "split", label: "編輯兼預覽", shortcut: "Ctrl+1" },
  { id: "edit", label: "僅編輯", shortcut: "Ctrl+2" },
  { id: "preview", label: "僅預覽", shortcut: "Ctrl+3" },
];

export function ModeSwitch({ disabled = false }: { disabled?: boolean }) {
  const mode = useUi((s) => s.mode);
  const setMode = useUi((s) => s.setMode);
  const hover = useHoverIntent<ViewMode>();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (MODES.findIndex((m) => m.id === mode) + step + MODES.length) % MODES.length;
    setMode(MODES[i].id);
    refs.current[i]?.focus();
  };

  return (
    <div
      className="seg"
      role="radiogroup"
      aria-label="檢視模式"
      aria-disabled={disabled}
      onKeyDown={onKeyDown}
      style={{ "--i": MODES.findIndex((m) => m.id === mode) } as React.CSSProperties}
    >
      <span className="thumb" aria-hidden="true" />
      {MODES.map((m, i) => {
        const Icon = MODE_ICONS[m.id];
        const on = m.id === mode;
        return (
          <button
            key={m.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={on ? "m on" : "m"}
            role="radio"
            aria-checked={on}
            aria-label={`${m.label} ${m.shortcut}`}
            tabIndex={on ? 0 : -1}
            disabled={disabled}
            onClick={() => setMode(m.id)}
            onMouseEnter={() => hover.enter(m.id)}
            onMouseLeave={hover.leave}
          >
            <Icon />
            {hover.active === m.id && <Tooltip label={m.label} shortcut={m.shortcut} />}
          </button>
        );
      })}
    </div>
  );
}
