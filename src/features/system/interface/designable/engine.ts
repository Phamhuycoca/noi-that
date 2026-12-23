import {
  createBehavior,
  createResource,
  Engine,
  GlobalRegistry,
  TreeNode,
} from "@designable-next/core";
import {
  DragDropDriver,
  MouseClickDriver,
  MouseMoveDriver,
  ViewportResizeDriver,
  ViewportScrollDriver,
} from "@designable-next/core/lib/drivers";
import {
  useAutoScrollEffect,
  useCursorEffect,
  useDragDropEffect,
  useSelectionEffect,
  useViewportEffect,
  useWorkspaceEffect,
} from "@designable-next/core/lib/effects";
import { batch, reaction, untracked } from "@formily/reactive";
import {
  components,
  isBlock,
  kindName,
  type ComponentKind,
  type DesignerItem,
} from "../model";
import { contentKinds, type ContentKind } from "../content";

export type WidgetKind = ComponentKind | ContentKind;
export const WORKSPACE = "interface";
const widgetKinds = [
  ...Object.keys(contentKinds),
  ...Object.keys(components),
] as WidgetKind[];
export const widgetName = (kind: WidgetKind) =>
  Object.hasOwn(contentKinds, kind)
    ? kindName(kind)
    : components[kind as ComponentKind];

// Where a node the design does not know yet came from.
export type EntrySource =
  { kind: WidgetKind } | { template: string } | { copyOf: string };
export type TreeEntry = { id: string; source?: EntrySource };

const LANGUAGE = "vi-vn";
GlobalRegistry.registerDesignerLocales({
  [LANGUAGE]: { panels: { Component: "Widget" } },
});
GlobalRegistry.setDesignerLanguage(LANGUAGE);
const titled = (title: string) => ({ [LANGUAGE]: { title } });
GlobalRegistry.registerDesignerBehaviors({
  Page: {
    Behavior: createBehavior({
      name: "Page",
      selector: "Page",
      designerProps: { droppable: true },
      designerLocales: titled("Trang"),
    }),
  },
  Item: {
    Behavior: createBehavior(
      {
        name: "Component",
        selector: (node) => node.componentName === "Item" && !node.props?.kind,
        designerLocales: titled("Component"),
      },
      ...widgetKinds.map((kind) => ({
        name: kind,
        selector: (node: TreeNode) =>
          node.componentName === "Item" && node.props?.kind === kind,
        designerLocales: titled(widgetName(kind)),
      })),
    ),
  },
});

// Without Designable's keyboard driver: it listens on the whole window, so
// Backspace anywhere would delete the selected widget. The formula, multi-select
// and free-resize effects are left out as well.
export const createEditorEngine = () =>
  untracked(
    () =>
      new Engine({
        rootComponentName: "Page",
        effects: [
          useCursorEffect,
          useViewportEffect,
          useDragDropEffect,
          useSelectionEffect,
          useAutoScrollEffect,
          useWorkspaceEffect,
        ],
        drivers: [
          MouseMoveDriver,
          DragDropDriver,
          MouseClickDriver,
          ViewportResizeDriver,
          ViewportScrollDriver,
        ],
      }),
  );
export const editorOperation = (engine: Engine) =>
  engine.workbench.ensureWorkspace({ id: WORKSPACE }).operation;
export const editorTree = (engine: Engine) => editorOperation(engine).tree;

export type Source = { title: string; node: TreeNode };
const makeSource = (title: string, props: EntrySource): Source => ({
  title,
  node: createResource({
    elements: [{ componentName: "Item", props }],
  })[0].node!,
});
export const paletteSource = (kind: WidgetKind) =>
  makeSource(widgetName(kind), { kind });
export const templateSource = (template: string, title: string) =>
  makeSource(title, { template });

// The tree holds only which items there are and their order.
export function syncTree(tree: TreeNode, items: DesignerItem[]) {
  batch(() => {
    const known = new Map(tree.children.map((node) => [node.id, node]));
    const next = items.map((item) => {
      const props = {
        item: item.id,
        ...(isBlock(item) ? {} : { kind: item.kind }),
      };
      const node = known.get(item.id);
      if (!node)
        return new TreeNode(
          { id: item.id, componentName: "Item", props },
          tree,
        );
      known.delete(item.id);
      // A dropped node still describes its source; from now on it is this item.
      if (node.props?.item !== item.id) node.props = props;
      return node;
    });
    known.forEach((node) => node.remove());
    if (
      next.length !== tree.children.length ||
      next.some((node, index) => node !== tree.children[index])
    )
      tree.children = next;
  });
}
const entryOf = (node: TreeNode): TreeEntry => {
  const { item, kind, template } = node.props ?? {};
  if (item === node.id) return { id: node.id };
  return {
    id: node.id,
    source: item ? { copyOf: item } : template ? { template } : { kind },
  };
};
export const watchTree = (
  tree: TreeNode,
  changed: (entries: TreeEntry[]) => void,
) =>
  reaction(
    () => tree.children.map((node) => node.id).join(" "),
    () => changed(tree.children.map(entryOf)),
  );

export function arrange(
  items: DesignerItem[],
  entries: TreeEntry[],
  created: Record<string, DesignerItem[]>,
): DesignerItem[] {
  const known = new Map(items.map((item) => [item.id, item]));
  return entries.flatMap(({ id }) => {
    const item = known.get(id);
    return item ? [item] : (created[id] ?? []);
  });
}
