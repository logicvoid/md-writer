import { useEffect } from "react";
import { TopBar } from "./app/TopBar";
import { loadSettings, saveSettings } from "./settings/settings";
import { registerShortcuts } from "./shortcuts";
import { subscribeUiPersistence, useUi } from "./ui/uiStore";

export default function App() {
  useEffect(() => {
    let off = () => {};
    let cancelled = false;
    void loadSettings().then((s) => {
      if (cancelled) return;
      useUi.getState().hydrate(s, window.matchMedia("(prefers-color-scheme: dark)").matches);
      off = subscribeUiPersistence((patch) => void saveSettings(patch));
    });
    return () => {
      cancelled = true;
      off();
    };
  }, []);

  useEffect(() => {
    const ui = useUi.getState;
    return registerShortcuts({
      "Ctrl+1": () => ui().setMode("split"),
      "Ctrl+2": () => ui().setMode("edit"),
      "Ctrl+3": () => ui().setMode("preview"),
      "Ctrl+Shift+L": () => ui().toggleTheme(),
    });
  }, []);

  return (
    <div className="app">
      <TopBar onOpen={() => {}} onSave={() => {}} recentSlot={null} />
    </div>
  );
}
