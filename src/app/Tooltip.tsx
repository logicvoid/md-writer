import { useCallback, useEffect, useRef, useState } from "react";

const DELAY_MS = 400;

/** Hover state that turns on only after the pointer rests for 400ms. */
export function useHoverIntent<K>() {
  const [active, setActive] = useState<K | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const enter = useCallback((key: K) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(key), DELAY_MS);
  }, []);
  const leave = useCallback(() => {
    clearTimeout(timer.current);
    setActive(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);
  return { active, enter, leave };
}

export function Tooltip({ label, shortcut }: { label: string; shortcut?: string }) {
  return (
    <span className="tip" role="tooltip">
      {label}
      {shortcut && <kbd>{shortcut}</kbd>}
    </span>
  );
}
