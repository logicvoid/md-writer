import taskLists from "@hackmd/markdown-it-task-lists";
import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdownLang from "highlight.js/lib/languages/markdown";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import MarkdownIt from "markdown-it";
import { joinPath } from "../lib/paths";

export interface RenderOptions {
  /** Folder of the open file; null for untitled documents. */
  baseDir: string | null;
}

for (const [name, lang] of Object.entries({
  bash, c, cpp, csharp, css, go, java, javascript, json, markdown: markdownLang, python, rust, sql, typescript, xml, yaml,
})) {
  hljs.registerLanguage(name, lang);
}

const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
md.use(taskLists, { enabled: false });
const escape = md.utils.escapeHtml;

// Every top-level-ish block remembers its first source line, for scroll sync.
const LINE_TOKENS = new Set([
  "paragraph_open", "heading_open", "list_item_open", "bullet_list_open", "ordered_list_open",
  "blockquote_open", "table_open", "tr_open", "hr", "fence", "code_block",
]);

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

md.core.ruler.push("line_and_ids", (state) => {
  const seen = new Map<string, number>();
  state.tokens.forEach((tok, i) => {
    if (tok.map && LINE_TOKENS.has(tok.type)) tok.attrSet("data-line", String(tok.map[0]));
    if (tok.type === "heading_open") {
      const inline = state.tokens[i + 1];
      const base = slugify(inline?.children?.map((c) => c.content).join("") ?? "") || "section";
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      tok.attrSet("id", n === 1 ? base : `${base}-${n}`);
      // Kept so ids can be re-numbered across separately rendered blocks.
      tok.attrSet("data-slug", base);
    }
  });
});

md.renderer.rules.fence = (tokens, idx) => {
  const tok = tokens[idx];
  const lang = tok.info.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const line = String(tok.attrGet("data-line") ?? "");
  if (lang === "mermaid") {
    // URL-encoded: DOMPurify drops attribute values containing "-->", which mermaid arrows do.
    return `<div class="mermaid-block" data-line="${line}" data-source="${encodeURIComponent(tok.content)}"></div>\n`;
  }
  const body = hljs.getLanguage(lang)
    ? hljs.highlight(tok.content, { language: lang, ignoreIllegals: true }).value
    : escape(tok.content);
  const cls = lang ? ` language-${escape(lang)}` : "";
  return `<pre data-line="${line}"><code class="hljs${cls}">${body}</code></pre>\n`;
};

function safeDecode(s: string): string {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
}

const REMOTE = /^(?:https?:|data:|blob:|asset:)/i;
const ABSOLUTE = /^(?:[a-zA-Z]:[\\/]|\\\\|\/)/;

// The active options for the current render call (renderMarkdown is synchronous).
let current: RenderOptions = { baseDir: null };

const defaultImage = md.renderer.rules.image!;
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const tok = tokens[idx];
  const src = String(tok.attrGet("src") ?? "");
  if (!REMOTE.test(src)) {
    // Local images get no src here: the preview first allows exactly these files
    // in the asset scope, then points src at them.
    tok.attrs = tok.attrs?.filter(([name]) => name !== "src") ?? null;
    const path = safeDecode(src);
    if (ABSOLUTE.test(path)) tok.attrSet("data-path", path);
    else if (current.baseDir) tok.attrSet("data-path", joinPath(current.baseDir, path));
    else tok.attrJoin("class", "img-unresolved");
  }
  return defaultImage(tokens, idx, options, env, self);
};

// Typora-style ![](./my pic.png): CommonMark needs <...> around a destination with
// spaces, so add them. Titled images (quotes), fenced code and inline code are left alone.
const BARE_IMAGE = /!\[([^\]\n]*)\]\(([^()<>"'\n]*\s[^()<>"'\n]*)\)/g;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

function wrapBareImagePaths(source: string): string {
  if (!source.includes("![")) return source;
  let fence: string | null = null;
  return source
    .split("\n")
    .map((line) => {
      const f = FENCE.exec(line)?.[1];
      if (f && (!fence || (f[0] === fence[0] && f.length >= fence.length))) {
        fence = fence ? null : f;
        return line;
      }
      if (fence || !line.includes("![")) return line;
      // Odd parts are inline code spans.
      return line
        .split(/(`+[^`]*`+)/)
        .map((part, i) => (i % 2 ? part : part.replace(BARE_IMAGE, (_, alt, dest) => `![${alt}](<${dest.trim()}>)`)))
        .join("");
    })
    .join("\n");
}

// Tags that could navigate or restyle the app itself, not just the document.
const FORBID_TAGS = ["style", "form", "button", "select", "textarea", "area"];

const ALLOWED_URI = /^(?:(?:https?|mailto|tel|asset):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

function sanitize(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ["data-line", "data-source", "data-path", "data-slug"],
    FORBID_TAGS,
    ALLOWED_URI_REGEXP: ALLOWED_URI,
  });
}

export function renderMarkdown(source: string, opts: RenderOptions): string {
  current = opts;
  return sanitize(md.render(wrapBareImagePaths(source)));
}

/**
 * Renders one top-level block on its own. `env` carries the whole document's link
 * reference definitions; data-line values are relative to the block's first line.
 */
export function renderBlock(source: string, opts: RenderOptions & { env?: Parameters<typeof md.render>[1] }): string {
  current = opts;
  return sanitize(md.render(wrapBareImagePaths(source), { references: opts.env?.references }));
}

export { wrapBareImagePaths };
