"""Fill shared sample content into the three direction mockups.

Each direction's own HTML lives in src/<name>.html with placeholders
<!--EDITOR--> and <!--PREVIEW-->. Output goes next to this script.
"""
import html
import re
from pathlib import Path

HERE = Path(__file__).parent

SAMPLE = """# 專案週報：md-writer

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
"""

CURSOR_LINE = 5  # 1-based line that shows the caret


def inline(s: str) -> str:
    s = html.escape(s, quote=False)
    s = re.sub(r"(\*\*)(.+?)(\*\*)", r'<span class="t-mark">\1</span><span class="t-strong">\2</span><span class="t-mark">\3</span>', s)
    s = re.sub(r"(?<![\*>])(\*)([^*<]+?)(\*)(?!\*)", r'<span class="t-mark">\1</span><span class="t-em">\2</span><span class="t-mark">\3</span>', s)
    return s


def editor_html() -> str:
    out = []
    fence = None
    for i, raw in enumerate(SAMPLE.rstrip("\n").split("\n"), 1):
        esc = html.escape(raw, quote=False)
        if raw.startswith("```"):
            fence = None if fence else (raw[3:] or "text")
            body = f'<span class="t-fence">{esc}</span>'
        elif fence:
            body = f'<span class="t-code">{esc}</span>'
        elif raw.startswith("#"):
            hashes, _, rest = raw.partition(" ")
            body = f'<span class="t-mark">{hashes}</span> <span class="t-h t-h{len(hashes)}">{inline(rest)}</span>'
        elif raw.startswith("- [ ] "):
            body = f'<span class="t-mark">- [ ]</span> {inline(raw[6:])}'
        elif raw.startswith("- "):
            body = f'<span class="t-mark">-</span> {inline(raw[2:])}'
        elif raw.startswith("> "):
            body = f'<span class="t-mark">&gt;</span> <span class="t-quote">{inline(raw[2:])}</span>'
        elif raw.startswith("|"):
            body = re.sub(r"\|", '<span class="t-mark">|</span>', esc)
        else:
            body = inline(raw)
        cur = ' is-current' if i == CURSOR_LINE else ''
        caret = '<span class="caret"></span>' if i == CURSOR_LINE else ''
        out.append(f'<div class="ln{cur}"><span class="no">{i}</span><span class="tx">{body or "&#8203;"}{caret}</span></div>')
    return "\n".join(out)


MERMAID_SVG = """<svg class="mermaid" viewBox="0 0 520 70" role="img" aria-label="開啟檔案 到 讀取內容 到 渲染預覽">
  <g class="node"><rect x="1" y="15" width="128" height="40" rx="6"/><text x="65" y="40">開啟檔案</text></g>
  <path class="edge" d="M131 35 H189"/><path class="arrow" d="M183 30 L191 35 L183 40"/>
  <g class="node"><rect x="193" y="15" width="128" height="40" rx="6"/><text x="257" y="40">讀取內容</text></g>
  <path class="edge" d="M323 35 H381"/><path class="arrow" d="M375 30 L383 35 L375 40"/>
  <g class="node"><rect x="385" y="15" width="128" height="40" rx="6"/><text x="449" y="40">渲染預覽</text></g>
</svg>"""

PREVIEW = f"""<h1>專案週報：md-writer</h1>
<p>這週完成了<strong>編輯器核心</strong>與<em>即時預覽</em>，下週開始做分頁與最近開啟檔案。</p>
<h2>本週進度</h2>
<ul>
<li>編輯區改用 CodeMirror 6，支援語法上色與復原</li>
<li>預覽在輸入後 120ms 內更新</li>
<li class="task"><span class="box"></span>拖曳分隔線記住上次比例</li>
</ul>
<blockquote><p>預覽區的圖片會以 md 檔所在資料夾解析相對路徑。</p></blockquote>
<h2>開檔流程</h2>
{MERMAID_SVG}
<h2>指令</h2>
<pre><code><span class="k-attr">#[tauri::command]</span>
<span class="k-kw">fn</span> <span class="k-fn">read_file</span>(path: <span class="k-ty">String</span>) -&gt; <span class="k-ty">Result</span>&lt;<span class="k-ty">String</span>, <span class="k-ty">String</span>&gt; {{
    std::fs::<span class="k-fn">read_to_string</span>(&amp;path).<span class="k-fn">map_err</span>(|e| e.<span class="k-fn">to_string</span>())
}}</code></pre>
<table>
<thead><tr><th>模式</th><th>快捷鍵</th></tr></thead>
<tbody>
<tr><td>編輯兼預覽</td><td><kbd>Ctrl+1</kbd></td></tr>
<tr><td>僅編輯</td><td><kbd>Ctrl+2</kbd></td></tr>
<tr><td>僅預覽</td><td><kbd>Ctrl+3</kbd></td></tr>
</tbody>
</table>"""


def main() -> None:
    ed = editor_html()
    for src in sorted((HERE / "src").glob("*.html")):
        page = src.read_text(encoding="utf-8")
        page = page.replace("<!--EDITOR-->", ed).replace("<!--PREVIEW-->", PREVIEW)
        # One source, one output per theme; the tooltip only shows in the dark shot.
        for theme, label in (("dark", "暗色"), ("light", "淺色")):
            out = page.replace("{{THEME}}", theme).replace("{{THEME_LABEL}}", label)
            name = f"{src.stem}-{theme}.html"
            (HERE / name).write_text(out, encoding="utf-8")
            print("wrote", name)


if __name__ == "__main__":
    main()
