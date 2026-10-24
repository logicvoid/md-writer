import { useRef, useState } from "react";
import { useUi } from "../ui/uiStore";
import { ratioFromPointer } from "./splitMath";

/** Vertical divider: drag to resize live, double-click to reset to 50%. */
export function Splitter({ getContainer }: { getContainer: () => HTMLElement | null }) {
  const setSplitRatio = useUi((s) => s.setSplitRatio);
  const resetSplit = useUi((s) => s.resetSplit);
  const dragging = useRef(false);
  const [active, setActive] = useState(false);

  const move = (clientX: number) => {
    const el = getContainer();
    if (!el) return;
    const r = el.getBoundingClientRect();
    setSplitRatio(ratioFromPointer(clientX, r.left, r.width));
  };

  return (
    <div
      className={active ? "split active" : "split"}
      role="separator"
      aria-orientation="vertical"
      aria-label="調整編輯與預覽的寬度"
      onPointerDown={(e) => {
        dragging.current = true;
        setActive(true);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => dragging.current && move(e.clientX)}
      onPointerUp={(e) => {
        dragging.current = false;
        setActive(false);
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }}
      onDoubleClick={resetSplit}
    />
  );
}
