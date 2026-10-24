import { getCurrentWindow } from "@tauri-apps/api/window";
import { inTauri } from "../platform";

function act(fn: (w: ReturnType<typeof getCurrentWindow>) => Promise<void>) {
  return () => {
    if (inTauri()) void fn(getCurrentWindow());
  };
}

export function WindowControls() {
  return (
    <div className="win">
      <button aria-label="最小化" onClick={act((w) => w.minimize())}>
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5h10" /></svg>
      </button>
      <button aria-label="最大化" onClick={act((w) => w.toggleMaximize())}>
        <svg viewBox="0 0 10 10" aria-hidden="true"><rect x=".5" y=".5" width="9" height="9" /></svg>
      </button>
      <button className="close" aria-label="關閉" onClick={act((w) => w.close())}>
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0l10 10M10 0L0 10" /></svg>
      </button>
    </div>
  );
}
