import { __resetMermaidCache, renderMermaidBlocks } from "./mermaid";

const mock = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn(async (_id: string, _src: string) => ({ svg: "<svg data-test></svg>" })),
}));
vi.mock("mermaid", () => ({ default: mock }));

const block = (src: string) => `<div class="mermaid-block" data-source="${encodeURIComponent(src)}"></div>`;
let root: HTMLElement;

beforeEach(() => {
  __resetMermaidCache();
  mock.render.mockClear();
  mock.initialize.mockClear();
  root = document.createElement("div");
});

test("same source is rendered once across updates", async () => {
  root.innerHTML = block("flowchart LR\n A-->B");
  await renderMermaidBlocks(root, "dark");
  root.innerHTML = block("flowchart LR\n A-->B");
  await renderMermaidBlocks(root, "dark");
  expect(mock.render).toHaveBeenCalledTimes(1);
  expect(mock.render.mock.calls[0][1]).toBe("flowchart LR\n A-->B");
  expect(root.querySelector("svg")).not.toBeNull();
});

test("diagrams already showing for this theme are not touched again", async () => {
  root.innerHTML = block("flowchart LR\n A-->B");
  await renderMermaidBlocks(root, "dark");
  const svg = root.querySelector("svg");
  await renderMermaidBlocks(root, "dark");
  expect(root.querySelector("svg")).toBe(svg);
  await renderMermaidBlocks(root, "light");
  expect(root.querySelector("svg")).not.toBe(svg);
});

test("theme change re-renders with the new mermaid theme", async () => {
  root.innerHTML = block("flowchart LR\n A-->B");
  await renderMermaidBlocks(root, "dark");
  root.innerHTML = block("flowchart LR\n A-->B");
  await renderMermaidBlocks(root, "light");
  expect(mock.render).toHaveBeenCalledTimes(2);
  expect(mock.initialize).toHaveBeenLastCalledWith(expect.objectContaining({
      theme: "base",
      securityLevel: "strict",
      themeVariables: expect.objectContaining({ darkMode: false, primaryBorderColor: "#d8942f" }),
    }));
});

test("syntax error shows inline error and other blocks still render", async () => {
  mock.render.mockImplementation(async (_id: string, src: string) => {
    if (src.includes("BROKEN")) throw new Error("Parse error on line 1");
    return { svg: "<svg></svg>" };
  });
  root.innerHTML = block("BROKEN") + block("flowchart LR\n A-->B");
  await expect(renderMermaidBlocks(root, "dark")).resolves.toBeUndefined();
  const [bad, good] = root.querySelectorAll(".mermaid-block");
  expect(bad.querySelector(".mermaid-error")).toHaveTextContent("Mermaid 語法錯誤：Parse error on line 1");
  expect(good.querySelector("svg")).not.toBeNull();
});
