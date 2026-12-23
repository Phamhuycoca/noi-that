import { createContext, useContext } from "react";
import type { DesignerConfig, DesignerItem } from "../model";

export type CanvasSize = NonNullable<DesignerConfig["canvasSize"]>;
type Editor = {
  config: DesignerConfig;
  isComponent: boolean;
  selected?: string;
  select: (id: string) => void;
  resizeCanvas: (size: CanvasSize) => void;
  resizeItem: (
    item: DesignerItem,
    size: { columnSpan?: number; height?: number },
  ) => void;
};
// Designable renders the canvas from its tree; the content comes from here.
export const EditorContext = createContext<Editor | null>(null);
export function useEditor() {
  const editor = useContext(EditorContext);
  if (!editor) throw Error("EditorContext is missing");
  return editor;
}
