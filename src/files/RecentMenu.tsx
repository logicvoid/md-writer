import { useEffect, useRef, useState } from "react";
import { basename, dirname, normalizePath } from "../lib/paths";
import { useTabs } from "../tabs/tabsStore";
import { openRecent } from "./fileActions";
import { useRecent } from "./recent";
import "./RecentMenu.css";

export function RecentMenu() {
  const recent = useRecent((s) => s.recent);
  const clear = useRecent((s) => s.clear);
  const activePath = useTabs((s) => s.tabs.find((t) => t.id === s.activeId)?.path ?? null);
  // Name the most recent file that is not already in front of the user.
  const label = recent.find((p) => !activePath || normalizePath(p) !== normalizePath(activePath));
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (path: string) => {
    setOpen(false);
    void openRecent(path);
  };

  return (
    <div className="recent" ref={root}>
      <button
        className="recent-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {label ? `最近：${basename(label)}` : "最近開啟"}
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" /></svg>
      </button>
      {open && (
        <div className="recent-menu" role="menu" aria-label="最近開啟的檔案">
          {recent.length === 0 ? (
            <p className="recent-empty">還沒有最近開啟的檔案</p>
          ) : (
            <>
              {recent.map((p) => (
                <button key={p} role="menuitem" className="recent-item" onClick={() => pick(p)} title={p}>
                  <b>{basename(p)}</b>
                  <small>{dirname(p)}</small>
                </button>
              ))}
              <hr />
              <button role="menuitem" className="recent-item recent-clear" onClick={clear}>
                清除清單
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
