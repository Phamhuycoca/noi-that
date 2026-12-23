import { useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  fieldLabel,
  isContent,
  kindName,
  fieldSpan,
  frameHeight,
  MAX_HEIGHT,
  MIN_HEIGHT,
  minSpan,
  sizesPicture,
  type DesignerField,
} from "./model";
import { IMAGE_HEIGHT } from "./ContentView";
import { ControlPreview } from "./ControlPreview";
import { ResizeHandle, type Size } from "./ResizeHandle";
import { CardBar, type CardActions } from "./CardBar";
import { columnPixels } from "./columnPixels";

type SizeChange = { columnSpan?: number; height?: number };
// Dragging one direction must not freeze the other at its measured value.
const changed = (size: Size, start: Size): SizeChange => ({
  ...(size.width !== start.width ? { columnSpan: size.width } : {}),
  ...(size.height !== start.height ? { height: size.height } : {}),
});

export function FieldCard({
  field,
  selected,
  columns,
  resize,
  ...actions
}: {
  field: DesignerField;
  selected: boolean;
  columns: number;
  resize: (change: SizeChange) => void;
} & CardActions) {
  const { select } = actions;
  const label = fieldLabel(field);
  const cardRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<SizeChange>();
  const span = draft?.columnSpan ?? fieldSpan(field, columns);
  const shown = { ...field, height: draft?.height ?? field.height };
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id });
  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        cardRef.current = node;
      }}
      className={`interface-field ${selected ? "is-selected" : ""}`}
      style={{
        // Cards differ in size; scaling them to fit each other distorts them.
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        gridColumn: `span ${span}`,
      }}
    >
      <CardBar
        name={label}
        title={
          <>
            {!isContent(field) && field.required && (
              <span className="interface-required">* </span>
            )}
            {label}
          </>
        }
        drag={{ ...attributes, ...listeners }}
        {...actions}
      />
      <div
        className={`interface-field-sample sample-${field.kind} ${isContent(field) ? "is-content" : ""}`}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        }}
        onClick={select}
        aria-label={`Cấu hình ${label}`}
      >
        <div
          ref={controlRef}
          inert
          style={{ pointerEvents: "none", minHeight: frameHeight(shown) }}
        >
          <ControlPreview field={shown} />
        </div>
      </div>
      <small>
        {kindName(field.kind)}
        {!isContent(field) && ` · ${field.name}`}
      </small>
      <ResizeHandle
        className="interface-field-corner"
        label={`Đổi kích thước ${label}`}
        keyStep={{ width: 1, height: 8 }}
        heightDeadZone={8}
        read={() => ({
          width: fieldSpan(field, columns),
          height: Math.max(
            MIN_HEIGHT,
            field.height ??
              // Here the height is that of the picture, not of the whole card.
              (sizesPicture(field.kind)
                ? IMAGE_HEIGHT
                : (controlRef.current?.offsetHeight ?? 0)),
          ),
        })}
        bounds={() => ({
          min: {
            width: Math.min(minSpan(columns), fieldSpan(field, columns)),
            height: MIN_HEIGHT,
          },
          max: { width: columns, height: MAX_HEIGHT },
          pixelsPerUnit: columnPixels(cardRef.current?.parentElement, columns),
        })}
        preview={(size, start) =>
          setDraft(size && start ? changed(size, start) : undefined)
        }
        commit={(size, start) => resize(changed(size, start))}
      />
    </div>
  );
}
