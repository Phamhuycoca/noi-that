// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { TreeNode } from "@designable-next/core";
import { makeWidget, type DesignerItem } from "../model";
import {
  arrange,
  createEditorEngine,
  editorTree,
  paletteSource,
  syncTree,
  templateSource,
  watchTree,
  type TreeEntry,
} from "./engine";

const setup = (items: DesignerItem[]) => {
  const engine = createEditorEngine();
  const tree = editorTree(engine);
  syncTree(tree, items);
  const changed = vi.fn<(entries: TreeEntry[]) => void>();
  const stop = watchTree(tree, changed);
  return { engine, tree, changed, stop };
};
const ids = (tree: TreeNode) => tree.children.map((node) => node.id);
const widgets = () => [
  makeWidget("Input"),
  makeWidget("Heading"),
  makeWidget("Select"),
];
// What Designable does when a palette item is dropped before a node.
const drop = (target: TreeNode, source: TreeNode) =>
  target.insertBefore(
    ...TreeNode.filterDroppable(
      TreeNode.filterDraggable([source]),
      target.parent!,
    ),
  );

it("mirrors the design in the tree and keeps nodes that stay", () => {
  const [a, b, c] = widgets();
  const { tree, changed } = setup([a, b]);
  expect(ids(tree)).toEqual([a.id, b.id]);
  const kept = tree.children[1];
  changed.mockClear();
  syncTree(tree, [b, c]);
  expect(ids(tree)).toEqual([b.id, c.id]);
  expect(tree.children[0]).toBe(kept);
  expect(tree.findById(a.id)).toBeUndefined();
  // One report at most: never the steps in between.
  expect(changed.mock.calls.length).toBeLessThanOrEqual(1);
});

it("reports a widget dropped from the palette at its position", () => {
  const [a, b] = widgets();
  const { tree, changed } = setup([a, b]);
  drop(tree.children[1], paletteSource("Rate").node);
  expect(changed).toHaveBeenCalledTimes(1);
  const entries = changed.mock.calls[0][0];
  expect(entries.map((entry) => entry.id)).toEqual([
    a.id,
    tree.children[1].id,
    b.id,
  ]);
  expect(entries[1]).toMatchObject({ source: { kind: "Rate" } });
  expect(entries[1].id).toMatch(/^[\w-]{1,80}$/);
});

it("reports a dropped component and lets a source be dropped again", () => {
  const [a] = widgets();
  const { tree, changed } = setup([a]);
  const source = templateSource("tpl", "Khách hàng").node;
  drop(tree.children[0], source);
  drop(tree.children[0], source);
  const entries = changed.mock.calls[1][0];
  expect(entries).toHaveLength(3);
  expect(entries[0].source).toEqual({ template: "tpl" });
  expect(entries[0].id).not.toBe(entries[1].id);
});

it("reports moving, copying and removing", () => {
  const [a, b, c] = widgets();
  const { tree, changed } = setup([a, b, c]);
  tree.children[0].insertBefore(tree.children[2]);
  expect(changed.mock.lastCall![0].map((e) => e.id)).toEqual([
    c.id,
    a.id,
    b.id,
  ]);
  tree.operation.selection.select(a.id);
  TreeNode.clone([tree.findById(a.id)!]);
  expect(changed.mock.lastCall![0][2].source).toEqual({ copyOf: a.id });
  TreeNode.remove([tree.findById(a.id)!]);
  expect(changed.mock.lastCall![0]).toHaveLength(3);
});

it("only lets widgets into the page, never into each other", () => {
  const [a, b] = widgets();
  const { tree } = setup([a, b]);
  const node = paletteSource("Rate").node;
  expect(tree.allowAppend([node])).toBe(true);
  expect(tree.children[0].allowAppend([node])).toBe(false);
});

it("names widgets in Vietnamese", () => {
  const [a, b] = widgets();
  const { tree } = setup([a, b]);
  expect(tree.children[0].getMessage("title")).toBe("Ô nhập văn bản");
  expect(tree.children[1].getMessage("title")).toBe("Tiêu đề");
  expect(tree.getMessage("title")).toBe("Trang");
});

it("arranges items by the tree, adding new ones and dropping removed ones", () => {
  const [a, b, c] = widgets();
  expect(
    arrange([a, b], [{ id: b.id }, { id: "new" }, { id: "gone" }], {
      new: [c],
    }),
  ).toEqual([b, c]);
});
