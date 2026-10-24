import { useEffect, useRef } from "react";
import { useDialogs } from "./dialogStore";
import "./Dialogs.css";

/** Renders the first queued dialog: modal, focus trapped, Enter = primary, Escape = cancel. */
export function Dialogs() {
  const current = useDialogs((s) => s.queue[0]);
  const answer = useDialogs((s) => s.answer);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!current) return;
    const restore = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLButtonElement>("button.primary")?.focus();
    return () => restore?.focus?.();
  }, [current]);

  if (!current) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      answer(current.id, current.cancelValue);
    } else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      const primary = current.buttons.find((b) => b.primary) ?? current.buttons[0];
      answer(current.id, primary.value);
    } else if (e.key === "Tab") {
      const buttons = [...(panel.current?.querySelectorAll("button") ?? [])];
      const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = (i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
      e.preventDefault();
      buttons[next]?.focus();
    }
    e.stopPropagation();
  };

  const titleId = `dlg-title-${current.id}`;
  return (
    <div className="dlg-backdrop">
      <div
        className="dlg"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panel}
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId}>{current.title}</h2>
        {current.body && <p>{current.body}</p>}
        <div className="dlg-actions">
          {current.buttons.map((b) => (
            <button key={b.value} className={b.primary ? "primary" : undefined} onClick={() => answer(current.id, b.value)}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
