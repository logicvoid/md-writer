import { renderMarkdown } from "./render";

const opts = { baseDir: "D:\\筆記" };
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const imgPath = (md: string, o = opts) => parse(renderMarkdown(md, o)).querySelector("img")?.getAttribute("data-path");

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
  const boxes = parse(html).querySelectorAll("input[type=checkbox]");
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
  const div = parse(html).querySelector(".mermaid-block")!;
  expect(div.getAttribute("data-line")).toBe("0");
  expect(decodeURIComponent(div.getAttribute("data-source")!)).toBe("flowchart LR\n A-->B\n");
});

test("headings get slug ids for #anchor links", () => {
  expect(renderMarkdown("## 本週 進度", opts)).toContain('id="本週-進度"');
  const twice = renderMarkdown("## A\n\n## A", opts);
  expect(twice).toContain('id="a"');
  expect(twice).toContain('id="a-2"');
});

test("local images carry their absolute path and no src until the folder scope allows them", () => {
  const img = parse(renderMarkdown("![](<./圖 1.png>)", opts)).querySelector("img")!;
  expect(img.getAttribute("data-path")).toBe("D:\\筆記\\圖 1.png");
  expect(img.hasAttribute("src")).toBe(false);
});

test("bare spaces in an image path work like Typora", () => {
  expect(imgPath("![](./圖 1.png)")).toBe("D:\\筆記\\圖 1.png");
  expect(imgPath("前面 ![圖](../assets/my pic.png) 後面")).toBe("D:\\assets\\my pic.png");
});

test("bare-space rewrite leaves code and titled images alone", () => {
  expect(renderMarkdown("```\n![](./圖 1.png)\n```", opts)).toContain("![](./圖 1.png)");
  expect(renderMarkdown("`![](./a b.png)`", opts)).toContain("<code>![](./a b.png)</code>");
  const titled = parse(renderMarkdown('![](a.png "說明")', opts)).querySelector("img")!;
  expect(titled.getAttribute("title")).toBe("說明");
  expect(titled.getAttribute("data-path")).toBe("D:\\筆記\\a.png");
});

test("percent-encoded relative image is decoded before resolving", () => {
  expect(imgPath("![](img/%E5%9C%96%201.png)")).toBe("D:\\筆記\\img\\圖 1.png");
});

test("relative image in untitled doc stays unresolved", () => {
  const html = renderMarkdown("![](a.png)", { baseDir: null });
  expect(html).toContain('class="img-unresolved"');
  expect(html).not.toContain("a.png\"");
});

test("remote and absolute images", () => {
  expect(renderMarkdown("![](https://x.org/a.png)", opts)).toContain('src="https://x.org/a.png"');
  expect(imgPath("![](C:\\pics\\a.png)")).toBe("C:\\pics\\a.png");
});

test("dangerous html is stripped", () => {
  const html = renderMarkdown(
    '<script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">x</a>\n\n[y](javascript:alert(2))',
    opts,
  );
  expect(html).not.toMatch(/<script|onerror|href="javascript:/i);
});

test("forms, image maps and style blocks cannot reach the app", () => {
  const html = renderMarkdown(
    'text\n\n<style>.bar{display:none}</style>\n\n<form action="https://x.org"><input name=q><button>go</button><select></select><textarea></textarea></form>\n\n<map><area href="https://x.org"></map>',
    opts,
  );
  expect(html).not.toMatch(/<style|<form|<button|<select|<textarea|<area/i);
});
