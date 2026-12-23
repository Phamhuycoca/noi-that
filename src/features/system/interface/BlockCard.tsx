import { useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  COMPONENT_COLUMNS,
  fieldLabel,
  fieldSpan,
  isContent,
  frameHeight,
  gridGap,
  type DesignerBlock,
} from "./model";
import { CardBar, type CardActions } from "./CardBar";
import { ControlPreview } from "./ControlPreview";
import { ResizeHandle } from "./ResizeHandle";
import { columnPixels } from "./columnPixels";

// A component placed in an interface: it moves, copies and disappears as one piece.
export function BlockCard({
  block,
  selected,
  columns,
  resize,
  ...actions
}: {
  block: DesignerBlock;
  selected: boolean;
  columns: number;
  resize: (change: { columnSpan: number }) => void;
} & CardActions) {
  const { select } = actions;
  const cardRef = useRef<HTMLDivElement>(null);
  const [draftSpan, setDraftSpan] = useState<number>();
  const name = `khối ${block.title}`;
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });
  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        cardRef.current = node;
      }}
      className={`interface-field interface-block ${selected ? "is-selected" : ""}`}
      style={{
        // Cards differ in size; scaling them to fit each other distorts them.
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        gridColumn: `span ${draftSpan ?? fieldSpan(block, columns)}`,
      }}
    >
      <CardBar
        name={name}
        title={<span style={{ fontWeight: 600 }}>{block.title}</span>}
        drag={{ ...attributes, ...listeners }}
        {...actions}
      />
      <div
        className="interface-block-body"
        role="button"
        tabIndex={0}
        aria-label={`Cấu hình ${name}`}
        onClick={select}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        }}
      >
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
              {!isContent(field) && (
                <div className="interface-block-label">
                  {field.required && (
                    <span className="interface-required">* </span>
                  )}
                  {fieldLabel(field)}
                </div>
              )}
              <div style={{ minHeight: frameHeight(field) }}>
                <ControlPreview field={field} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <small>Component · {block.fields.length} widget</small>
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
