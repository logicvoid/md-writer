import { useState } from "react";
import { closeTab, newFile } from "../files/fileActions";
import { isDirty, useTabs, type Tab } from "./tabsStore";
import "./TabBar.css";

function TabItem({ tab, active }: { tab: Tab; active: boolean }) {
  const activate = useTabs((s) => s.activate);
  const [hover, setHover] = useState(false);
  const dirty = isDirty(tab);
  return (
    <div
      className={active ? "tab on" : "tab"}
      role="tab"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      title={tab.path ?? tab.title}
      onClick={() => activate(tab.id)}
      onAuxClick={(e) => e.button === 1 && void closeTab(tab.id)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span className="tab-title">{tab.title}</span>
      {dirty && !hover ? (
        <span className="dot" data-testid="dirty-dot" aria-label="未儲存" />
      ) : (
        <button
          className="x"
          aria-label="關閉"
          title="關閉（Ctrl+W）"
          onClick={(e) => {
            e.stopPropagation();
            void closeTab(tab.id);
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}

export function TabBar() {
  const tabs = useTabs((s) => s.tabs);
  const activeId = useTabs((s) => s.activeId);
  return (
    <div className="tabbar">
      <div
        className="tabs"
        role="tablist"
        aria-label="開啟中的檔案"
        onWheel={(e) => {
          e.currentTarget.scrollLeft += e.deltaY;
        }}
      >
        {tabs.map((t) => (
          <TabItem key={t.id} tab={t} active={t.id === activeId} />
        ))}
      </div>
      <button className="tab-add" aria-label="新增檔案" title="新增檔案（Ctrl+N）" onClick={newFile}>
        +
      </button>
    </div>
  );
}
