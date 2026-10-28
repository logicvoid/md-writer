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
        {/* Same artwork as src-tauri/app-icon.svg, cropped to the tile. */}
        <svg className="logo" viewBox="16 16 224 224" aria-hidden="true">
          <rect x="16" y="16" width="224" height="224" rx="52" fill="#2bb3a3" />
          <path d="M84 44H150L190 84V200Q190 212 178 212H84Q72 212 72 200V56Q72 44 84 44Z" fill="#fff" />
          <path d="M150 44V76Q150 84 158 84H190Z" fill="#bfeee8" />
          <path d="M122 108l-8 72M152 108l-8 72M98 128h68M94 160h68" stroke="#12766b" strokeWidth="13" strokeLinecap="round" />
        </svg>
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
