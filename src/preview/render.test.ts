import { renderMarkdown } from "./render";

const opts = { baseDir: "D:\\筆記", toAssetUrl: (p: string) => "asset://localhost/" + encodeURIComponent(p) };

test("block elements carry source line", () => {
  const html = renderMarkdown("# 標題\n\n段落\n\n- a\n- b", opts);
  expect(html).toMatch(/<h1[^>]*data-line="0"/);
  expect(html).toMatch(/<p data-line="2">/);
  expect(html).toMatch(/<li data-line="4">/);
});

test("GFM table, strikethrough, task list", () => {
  const html = renderMarkdown("| a | b |\n|---|---|\n| 1 | 2 |\n\n~~x~~\n\n- [ ] todo\n- [x] done", opts);
  expect(html).toContain("<table");
  expect(html).toContain("<s>x</s>");
  const boxes = new DOMParser().parseFromString(html, "text/html").querySelectorAll("input[type=checkbox]");
  expect(boxes).toHaveLength(2);
  expect([...boxes].every((b) => b.hasAttribute("disabled"))).toBe(true);
  expect((boxes[0] as HTMLInputElement).checked).toBe(false);
  expect((boxes[1] as HTMLInputElement).checked).toBe(true);
});

test("fenced code is highlighted", () => {
  expect(renderMarkdown("```rust\nfn main() {}\n```", opts)).toContain('class="hljs-keyword"');
});

test("unknown language is escaped, not highlighted", () => {
  const html = renderMarkdown("```nope\n<b>x</b>\n```", opts);
  expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
});

test("mermaid fence becomes a placeholder with escaped source", () => {
  const html = renderMarkdown("```mermaid\nflowchart LR\n A-->B\n```", opts);
  const div = new DOMParser().parseFromString(html, "text/html").querySelector(".mermaid-block")!;
  expect(div.getAttribute("data-line")).toBe("0");
  expect(decodeURIComponent(div.getAttribute("data-source")!)).toBe("flowchart LR\n A-->B\n");
});

test("headings get slug ids for #anchor links", () => {
  expect(renderMarkdown("## 本週 進度", opts)).toContain('id="本週-進度"');
  const twice = renderMarkdown("## A\n\n## A", opts);
  expect(twice).toContain('id="a"');
  expect(twice).toContain('id="a-2"');
});

test("relative image resolves against file folder, CJK and spaces encoded", () => {
  // CommonMark needs <...> around a destination that contains spaces.
  const html = renderMarkdown("![](<./圖 1.png>)", opts);
  expect(html).toContain('src="asset://localhost/' + encodeURIComponent("D:\\筆記\\圖 1.png") + '"');
});

test("percent-encoded relative image is decoded before resolving", () => {
  const html = renderMarkdown("![](img/%E5%9C%96%201.png)", opts);
  expect(html).toContain(encodeURIComponent("D:\\筆記\\img\\圖 1.png"));
});

test("relative image in untitled doc stays unresolved", () => {
  const html = renderMarkdown("![](a.png)", { ...opts, baseDir: null });
  expect(html).toContain('class="img-unresolved"');
  expect(html).not.toContain('src="a.png"');
});

test("remote and absolute images", () => {
  expect(renderMarkdown("![](https://x.org/a.png)", opts)).toContain('src="https://x.org/a.png"');
  expect(renderMarkdown("![](C:\\pics\\a.png)", opts)).toContain(encodeURIComponent("C:\\pics\\a.png"));
});

test("dangerous html is stripped", () => {
  const html = renderMarkdown(
    '<script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">x</a>\n\n[y](javascript:alert(2))',
    opts,
  );
  expect(html).not.toMatch(/<script|onerror|href="javascript:/i);
});
