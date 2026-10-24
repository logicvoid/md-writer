import { isDirty, useTabs } from "../tabs/tabsStore";

/** Last line of defence: refuse to unload the page while any tab has unsaved changes. */
export function installUnloadGuard(): () => void {
  const onBeforeUnload = (e: BeforeUnloadEvent) => {
    if (useTabs.getState().tabs.some(isDirty)) e.preventDefault();
  };
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}
