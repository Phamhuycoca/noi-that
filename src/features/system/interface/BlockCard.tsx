import { useRef, useState, type HTMLAttributes } from "react";
import {
  COMPONENT_COLUMNS,
  fieldSpan,
  isContent,
  frameHeight,
  gridGap,
  type DesignerBlock,
} from "./model";
import { ControlPreview } from "./ControlPreview";
import { FieldLabel } from "./FieldLabel";
import { ResizeHandle } from "./ResizeHandle";
import { columnPixels } from "./columnPixels";
import { onActivate } from "./onActivate";

// A component placed in an interface: it moves, copies and disappears as one piece.
export function BlockCard({
  block,
  node,
  columns,
  selected,
  select,
  resize,
}: {
  block: DesignerBlock;
  // Marks the element as a node for Designable.
  node: HTMLAttributes<HTMLDivElement>;
  columns: number;
  selected: boolean;
  select: () => void;
  resize: (change: { columnSpan: number }) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [draftSpan, setDraftSpan] = useState<number>();
  const name = `khối ${block.title}`;
  return (
    <div
      {...node}
      ref={cardRef}
      className={`interface-field interface-block ${selected ? "is-selected" : ""}`}
      style={{ gridColumn: `span ${draftSpan ?? fieldSpan(block, columns)}` }}
    >
      <div
        className="interface-block-body"
        role="button"
        tabIndex={0}
        aria-label={`Cấu hình ${name}`}
        onClick={select}
        onKeyDown={onActivate(select)}
      >
        {block.title.trim() && (
          <div className="interface-block-heading">{block.title}</div>
        )}
        <div
          inert
          className="interface-form-grid interface-block-grid"
          style={{
            gridTemplateColumns: `repeat(${COMPONENT_COLUMNS}, minmax(0, 1fr))`,
            columnGap: gridGap(COMPONENT_COLUMNS),
          }}
        >
          {block.fields.map((field) => (
            <div
              key={field.id}
              style={{
                minWidth: 0,
                gridColumn: `span ${fieldSpan(field, COMPONENT_COLUMNS)}`,
              }}
            >
              {!isContent(field) && <FieldLabel field={field} />}
              <div style={{ minHeight: frameHeight(field) }}>
                <ControlPreview field={field} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {columns > 1 && (
        <ResizeHandle
          horizontal
          label={`Kéo giãn ${name}`}
          read={() => ({ width: fieldSpan(block, columns), height: 1 })}
          bounds={() => ({
            min: { width: 1, height: 1 },
            max: { width: columns, height: 1 },
            pixelsPerUnit: columnPixels(
              cardRef.current?.parentElement,
              columns,
            ),
          })}
          preview={(size) => setDraftSpan(size?.width)}
          commit={(size) => resize({ columnSpan: size.width })}
        />
      )}
    </div>
  );
}
