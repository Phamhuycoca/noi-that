import { useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { Empty } from "antd";
import { BlockCard } from "../BlockCard";
import { FieldCard } from "../FieldCard";
import { ResizeHandle } from "../ResizeHandle";
import { gridGap, isBlock } from "../model";
import { useEditor, type CanvasSize } from "./context";

const NODE_ID = "data-designer-node-id";
type NodeProps = { [NODE_ID]: string; children?: ReactNode };

export function Page({ children, ...props }: NodeProps) {
  const { config, isComponent, resizeCanvas } = useEditor();
  const frame = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<CanvasSize>();
  const size = config.canvasSize;
  const shown = draft ?? size;
  return (
    <div
      ref={frame}
      className="interface-canvas-frame"
      style={{ width: shown?.width ?? "100%" }}
      {...{ [NODE_ID]: props[NODE_ID] }}
    >
      <div
        className="interface-canvas"
        style={{ minHeight: shown?.height ?? 420 }}
      >
        {!config.fields.length && (
          <div className="interface-empty">
            <Empty
              description={
                isComponent
                  ? "Kéo widget vào đây để bắt đầu"
                  : "Kéo widget hoặc component vào đây để bắt đầu"
              }
            />
          </div>
        )}
        {/* Without padding, so Designable can tell full rows from columns. */}
        <div
          className="interface-canvas-grid"
          style={{
            gridTemplateColumns: `repeat(${config.columns}, minmax(0, 1fr))`,
            columnGap: gridGap(config.columns),
          }}
        >
          {children}
        </div>
      </div>
      <ResizeHandle
        label="Kéo giãn giao diện"
        read={() => ({
          width: Math.round(
            frame.current?.getBoundingClientRect().width ?? 600,
          ),
          height: size?.height ?? 420,
        })}
        bounds={() => ({
          min: { width: 240, height: 240 },
          max: { width: 1920, height: 1600 },
        })}
        preview={setDraft}
        commit={resizeCanvas}
      />
    </div>
  );
}
export function Item(props: NodeProps) {
  const id = props[NODE_ID];
  const { config, selected, select, resizeItem } = useEditor();
  const item = config.fields.find((entry) => entry.id === id);
  // A node that was just dropped gets its item in the same update.
  if (!item) return null;
  const shared = {
    // Shortcuts act on the selection, so the focus has to take it along.
    node: {
      [NODE_ID]: id,
      onFocus: () => select(id),
    } as HTMLAttributes<HTMLDivElement>,
    columns: config.columns,
    selected: id === selected,
    select: () => select(id),
  };
  return isBlock(item) ? (
    <BlockCard
      block={item}
      resize={(size) => resizeItem(item, size)}
      {...shared}
    />
  ) : (
    <FieldCard
      field={item}
      resize={(size) => resizeItem(item, size)}
      {...shared}
    />
  );
}
