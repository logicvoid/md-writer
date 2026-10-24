import { newFile, openRecent, openWithDialog } from "../files/fileActions";
import { useRecent } from "../files/recent";
import { basename, dirname } from "../lib/paths";
import "./EmptyState.css";

export function EmptyState() {
  const recent = useRecent((s) => s.recent).slice(0, 5);
  return (
    <main className="empty">
      <div className="empty-inner">
        <p className="empty-title">沒有開啟的檔案</p>
        <div className="empty-actions">
          <button className="primary" onClick={() => void openWithDialog()}>
            開啟檔案<kbd>Ctrl+O</kbd>
          </button>
          <button onClick={newFile}>
            新增檔案<kbd>Ctrl+N</kbd>
          </button>
        </div>
        {recent.length > 0 && (
          <ul className="empty-recent" aria-label="最近開啟">
            {recent.map((p) => (
              <li key={p}>
                <button onClick={() => void openRecent(p)} title={p}>
                  <b>{basename(p)}</b>
                  <small>{dirname(p)}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
