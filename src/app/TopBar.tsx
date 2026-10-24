import type { ReactNode } from "react";
import { ModeSwitch } from "./ModeSwitch";
import { ThemeToggle } from "./ThemeToggle";
import { WindowControls } from "./WindowControls";
import "./TopBar.css";

interface Props {
  /** False when no tab is open: save and the mode switch have nothing to act on. */
  hasDocument: boolean;
  onOpen: () => void;
  onSave: () => void;
  recentSlot: ReactNode;
}

// data-tauri-drag-region only applies to the element that carries it, so the
// empty areas get it and the buttons inside stay clickable.
export function TopBar({ hasDocument, onOpen, onSave, recentSlot }: Props) {
  return (
    <header className="bar" data-tauri-drag-region>
      <div className="left" data-tauri-drag-region>
        <span className="logo" aria-hidden="true">M↓</span>
        <button className="ib" aria-label="開啟檔案" title="開啟檔案（Ctrl+O）" onClick={onOpen}>
          <svg className="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5h4l1.5 1.5H14v6.5H2z" /></svg>
        </button>
        <button className="ib" aria-label="儲存" title="儲存（Ctrl+S）" onClick={onSave} disabled={!hasDocument}>
          <svg className="i" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 2.5h8l2 2v9H3z" />
            <path d="M5.5 2.5v3h5v-3M5.5 13.5v-4h5v4" />
          </svg>
        </button>
        <span className="sep" />
        {recentSlot}
      </div>
      <ModeSwitch disabled={!hasDocument} />
      <div className="right" data-tauri-drag-region>
        <ThemeToggle />
        <WindowControls />
      </div>
    </header>
  );
}
