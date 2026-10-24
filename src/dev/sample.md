# 專案週報：md-writer

這週完成了**編輯器核心**與*即時預覽*，下週開始做分頁與最近開啟檔案。

## 本週進度

- 編輯區改用 CodeMirror 6，支援語法上色與復原
- 預覽在輸入後 120ms 內更新
- [ ] 拖曳分隔線記住上次比例

> 預覽區的圖片會以 md 檔所在資料夾解析相對路徑。

## 開檔流程

```mermaid
flowchart LR
  A[開啟檔案] --> B[讀取內容] --> C[渲染預覽]
```

## 指令

```rust
#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|e| e.to_string())
}
```

| 模式 | 快捷鍵 |
| --- | --- |
| 編輯兼預覽 | Ctrl+1 |
| 僅編輯 | Ctrl+2 |
| 僅預覽 | Ctrl+3 |
