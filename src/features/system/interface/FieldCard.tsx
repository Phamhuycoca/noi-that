import { useRef, useState, type HTMLAttributes } from "react";
import {
  fieldLabel,
  isContent,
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
import { FieldLabel } from "./FieldLabel";
import { ResizeHandle, type Size } from "./ResizeHandle";
import { columnPixels } from "./columnPixels";
import { onActivate } from "./onActivate";

type SizeChange = { columnSpan?: number; height?: number };
// Dragging one direction must not freeze the other at its measured value.
const changed = (size: Size, start: Size): SizeChange => ({
  ...(size.width !== start.width ? { columnSpan: size.width } : {}),
  ...(size.height !== start.height ? { height: size.height } : {}),
});

export function FieldCard({
  field,
  node,
  columns,
  selected,
  select,
  resize,
}: {
  field: DesignerField;
  // Marks the element as a node for Designable.
  node: HTMLAttributes<HTMLDivElement>;
  columns: number;
  selected: boolean;
  select: () => void;
  resize: (change: SizeChange) => void;
}) {
  const label = fieldLabel(field);
  const cardRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<SizeChange>();
  const span = draft?.columnSpan ?? fieldSpan(field, columns);
  const shown = { ...field, height: draft?.height ?? field.height };
  return (
    <div
      {...node}
      ref={cardRef}
      className={`interface-field ${selected ? "is-selected" : ""}`}
      style={{ gridColumn: `span ${span}` }}
    >
      <div
        className={`interface-field-sample sample-${field.kind} ${isContent(field) ? "is-content" : ""}`}
        role="button"
        tabIndex={0}
        onKeyDown={onActivate(select)}
        onClick={select}
        aria-label={`Cấu hình ${label}`}
      >
        {!isContent(field) && <FieldLabel field={field} />}
        <div
          ref={controlRef}
          inert
          style={{ pointerEvents: "none", minHeight: frameHeight(shown) }}
        >
          <ControlPreview field={shown} />
        </div>
      </div>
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
