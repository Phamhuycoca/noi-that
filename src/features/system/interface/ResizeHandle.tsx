import { useRef } from "react";

export type Size = { width: number; height: number };
// pixelsPerUnit converts horizontal movement to columns; height is always pixels.
type ResizeBounds = { min: Size; max: Size; pixelsPerUnit?: number };

export function ResizeHandle({
  label,
  read,
  bounds,
  preview,
  commit,
  horizontal = false,
  keyStep,
  heightDeadZone = 0,
  className = "",
}: {
  label: string;
  read: () => Size;
  bounds: () => ResizeBounds;
  preview: (size?: Size, start?: Size) => void;
  commit: (size: Size, start: Size) => void;
  horizontal?: boolean;
  keyStep?: Size;
  // Vertical drift to ignore, so a mostly level drag changes only the width.
  heightDeadZone?: number;
  className?: string;
}) {
  const drag = useRef<{
    x: number;
    y: number;
    start: Size;
    latest: Size;
    limits: ResizeBounds;
    heightUnlocked: boolean;
  } | null>(null);
  function clamp(size: Size, limits: ResizeBounds): Size {
    return {
      width: Math.round(
        Math.max(limits.min.width, Math.min(limits.max.width, size.width)),
      ),
      height: Math.round(
        Math.max(limits.min.height, Math.min(limits.max.height, size.height)),
      ),
    };
  }
  function cancel() {
    drag.current = null;
    preview();
  }
  return (
    <button
      type="button"
      className={`interface-resize-handle ${horizontal ? "horizontal" : ""} ${className}`}
      aria-label={label}
      title={`${label}. Dùng chuột hoặc phím mũi tên; Escape để hủy.`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.focus();
        const start = read();
        drag.current = {
          x: event.clientX,
          y: event.clientY,
          start,
          latest: start,
          limits: bounds(),
          heightUnlocked: heightDeadZone === 0,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (!current) return;
        const scale = current.limits.pixelsPerUnit ?? 1;
        if (Math.abs(event.clientY - current.y) >= heightDeadZone)
          current.heightUnlocked = true;
        current.latest = clamp(
          {
            width: current.start.width + (event.clientX - current.x) / scale,
            height:
              horizontal || !current.heightUnlocked
                ? current.start.height
                : current.start.height + (event.clientY - current.y),
          },
          current.limits,
        );
        preview(current.latest, current.start);
      }}
      onPointerUp={(event) => {
        const current = drag.current;
        if (!current) return;
        drag.current = null;
        preview();
        if (
          current.latest.width !== current.start.width ||
          current.latest.height !== current.start.height
        )
          commit(current.latest, current.start);
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={() => {
        if (drag.current) cancel();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          cancel();
          return;
        }
        if (
          drag.current ||
          !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
            event.key,
          )
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.shiftKey ? 100 : 20;
        const { width: stepX, height: stepY } = keyStep ?? {
          width: horizontal ? 1 : step,
          height: step,
        };
        const start = read(),
          limits = bounds();
        const next = clamp(
          {
            width:
              start.width +
              (event.key === "ArrowRight"
                ? stepX
                : event.key === "ArrowLeft"
                  ? -stepX
                  : 0),
            height:
              start.height +
              (!horizontal
                ? event.key === "ArrowDown"
                  ? stepY
                  : event.key === "ArrowUp"
                    ? -stepY
                    : 0
                : 0),
          },
          limits,
        );
        if (next.width !== start.width || next.height !== start.height)
          commit(next, start);
      }}
    >
      <span aria-hidden="true">{horizontal ? "↔" : "◢"}</span>
    </button>
  );
}
