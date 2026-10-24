import sample from "../dev/sample.md?raw";
import { dedupeHeadingIds, patchBlocks, splitBlocks, type Block } from "./blocks";
import { renderBlock, renderMarkdown } from "./render";

const opts = { baseDir: "D:\\筆記" };

function renderAll(root: HTMLElement, source: string) {
  const { blocks, env } = splitBlocks(source);
  return patchBlocks(root, blocks, (b: Block) => renderBlock(b.src, { ...opts, env }), {
    shouldAbort: () => false,
  });
}

function absoluteLines(root: HTMLElement): number[] {
  return [...root.querySelectorAll<HTMLElement>("[data-line]")].map(
    (el) => Number(el.dataset.line) + Number(el.closest<HTMLElement>(".blk")?.dataset.start ?? 0),
  );
}

describe("splitBlocks", () => {
  test("top-level blocks with their first source line", () => {
    const { blocks } = splitBlocks("# A\n\npara\nmore\n\n- x\n- y\n\n```js\nx\n```");
    expect(blocks.map((b) => [b.start, b.src])).toEqual([
      [0, "# A"],
      [2, "para\nmore"],
      [5, "- x\n- y"],
      [8, "```js\nx\n```"],
    ]);
  });

  test("link reference definitions are shared with every block", () => {
    const { blocks, env } = splitBlocks("see [site][s]\n\n[s]: https://x.org");
    const html = renderBlock(blocks[0].src, { ...opts, env });
    expect(html).toContain('href="https://x.org"');
  });

  test("same block text gives the same key; changed references change every key", () => {
    const a = splitBlocks("p\n\n[r]: https://a.org");
    const b = splitBlocks("p\n\n[r]: https://b.org");
    expect(a.blocks[0].key).not.toBe(b.blocks[0].key);
    expect(splitBlocks("p\n\nq").blocks[0].key).toBe(splitBlocks("p\n\nzzz").blocks[0].key);
  });
});

describe("patchBlocks", () => {
  test("assembled blocks match a full render, with absolute source lines", async () => {
    const root = document.createElement("div");
    await renderAll(root, sample);
    const full = document.createElement("div");
    full.innerHTML = renderMarkdown(sample, opts);
    expect(root.textContent).toBe(full.textContent);
    expect(absoluteLines(root)).toEqual(
      [...full.querySelectorAll<HTMLElement>("[data-line]")].map((el) => Number(el.dataset.line)),
    );
  });

  test("editing one block re-renders only that block and keeps the other elements", async () => {
    const root = document.createElement("div");
    await renderAll(root, "# A\n\nfirst\n\nsecond\n\nthird");
    const before = [...root.children];
    const res = await renderAll(root, "# A\n\nfirst\n\nsecond!\n\nthird");
    expect(res).toMatchObject({ rendered: 1, completed: true });
    const after = [...root.children];
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(after[2]).not.toBe(before[2]);
    expect(after[3]).toBe(before[3]);
    expect(after[2].textContent?.trim()).toBe("second!");
  });

  test("inserting lines shifts later blocks without re-rendering them", async () => {
    const root = document.createElement("div");
    await renderAll(root, "a\n\nb\n\nc");
    const c = root.children[2] as HTMLElement;
    const res = await renderAll(root, "a\n\nnew\n\nb\n\nc");
    expect(res.rendered).toBe(1);
    expect(root.children[3]).toBe(c);
    expect(c.dataset.start).toBe("6");
  });

  test("duplicate blocks each get their own element", async () => {
    const root = document.createElement("div");
    await renderAll(root, "same\n\nsame\n\nsame");
    expect(root.children).toHaveLength(3);
    expect(new Set(root.children).size).toBe(3);
  });

  test("an aborted patch leaves the DOM untouched", async () => {
    const root = document.createElement("div");
    await renderAll(root, "a\n\nb");
    const before = root.innerHTML;
    const { blocks, env } = splitBlocks("x\n\ny\n\nz");
    let calls = 0;
    const res = await patchBlocks(root, blocks, (b) => renderBlock(b.src, { ...opts, env }), {
      shouldAbort: () => ++calls > 1,
      budgetMs: 0,
      yieldFn: async () => {},
    });
    expect(res.completed).toBe(false);
    expect(root.innerHTML).toBe(before);
  });
});

test("dedupeHeadingIds numbers repeated headings across blocks", async () => {
  const root = document.createElement("div");
  await renderAll(root, "## A\n\ntext\n\n## A\n\n## B");
  dedupeHeadingIds(root);
  expect([...root.querySelectorAll("h2")].map((h) => h.id)).toEqual(["a", "a-2", "b"]);
});

test("a single slow block still patches synchronously (no yield after the last block)", () => {
  const root = document.createElement("div");
  const { blocks, env } = splitBlocks("# only");
  let yielded = false;
  void patchBlocks(root, blocks, (b) => renderBlock(b.src, { ...opts, env }), {
    shouldAbort: () => false,
    budgetMs: -1,
    yieldFn: async () => {
      yielded = true;
    },
  });
  expect(yielded).toBe(false);
  expect(root.textContent?.trim()).toBe("only");
});

test("replacing a block in the middle moves no other element", async () => {
  const root = document.createElement("div");
  const doc = (mid: string) => ["a", "b", mid, "d", "e"].join("\n\n");
  await renderAll(root, doc("c"));
  const moves = { count: 0 };
  const realInsert = root.insertBefore.bind(root);
  root.insertBefore = ((node: Node, ref: Node | null) => {
    moves.count++;
    return realInsert(node, ref);
  }) as typeof root.insertBefore;
  await renderAll(root, doc("c!"));
  expect(moves.count).toBe(1);
  expect([...root.children].map((c) => c.textContent?.trim())).toEqual(["a", "b", "c!", "d", "e"]);
});
