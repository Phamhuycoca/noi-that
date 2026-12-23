import { useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "antd";
import {
  HolderOutlined,
  DeleteOutlined,
  CopyOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
} from "@ant-design/icons";
import {
  controlNames,
  fieldSpan,
  frameHeight,
  MAX_HEIGHT,
  MIN_HEIGHT,
  minSpan,
  type DesignerField,
} from "./model";
import { ControlPreview } from "./ControlPreview";
import { ResizeHandle, type Size } from "./ResizeHandle";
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
  select,
  remove,
  duplicate,
  move,
  first,
  last,
  columns,
  resize,
}: {
  field: DesignerField;
  selected: boolean;
  select: () => void;
  remove: () => void;
  duplicate: () => void;
  move: (offset: number) => void;
  first: boolean;
  last: boolean;
  columns: number;
  resize: (change: SizeChange) => void;
}) {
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
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        gridColumn: `span ${span}`,
      }}
    >
      <div className="interface-field-bar">
        <button
          className="interface-drag"
          aria-label={`Di chuyển ${field.title}`}
          {...attributes}
          {...listeners}
        >
          <HolderOutlined />
        </button>
        <button className="interface-field-title" onClick={select}>
          {field.required && <span className="interface-required">* </span>}
          {field.title || "Chưa đặt nhãn"}
        </button>
        <Button
          size="small"
          type="text"
          disabled={first}
          aria-label={`Đưa ${field.title} lên`}
          icon={<ArrowUpOutlined />}
          onClick={() => move(-1)}
        />
        <Button
          size="small"
          type="text"
          disabled={last}
          aria-label={`Đưa ${field.title} xuống`}
          icon={<ArrowDownOutlined />}
          onClick={() => move(1)}
        />
        <Button
          size="small"
          type="text"
          aria-label={`Nhân bản ${field.title}`}
          icon={<CopyOutlined />}
          onClick={duplicate}
        />
        <Button
          size="small"
          type="text"
          danger
          aria-label={`Xóa ${field.title}`}
          icon={<DeleteOutlined />}
          onClick={remove}
        />
      </div>
      <div
        className={`interface-field-sample sample-${field.kind}`}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        }}
        onClick={select}
        aria-label={`Cấu hình ${field.title}`}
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
        {controlNames[field.kind]} · {field.name}
      </small>
      <ResizeHandle
        className="interface-field-corner"
        label={`Đổi kích thước ${field.title}`}
        keyStep={{ width: 1, height: 8 }}
        read={() => ({
          width: fieldSpan(field, columns),
          height: Math.max(
            MIN_HEIGHT,
            field.height ?? controlRef.current?.offsetHeight ?? 0,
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
