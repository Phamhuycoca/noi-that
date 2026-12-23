import { useEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Button,
  Empty,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tag,
  message,
} from "antd";
import {
  HolderOutlined,
  PlusOutlined,
  DeleteOutlined,
  CopyOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
} from "@ant-design/icons";
import {
  components,
  controlNames,
  hasOptions,
  allFields,
  isBlock,
  fieldSpan,
  makeField,
  parseConfig,
  toSchema,
  validName,
  type ComponentKind,
  type DesignerConfig,
  type DesignerField,
} from "./model";
import { Renderer } from "./Renderer";
import { ControlPreview } from "./ControlPreview";
import { ResizeHandle, type Size } from "./ResizeHandle";
import { copyFields, type LibraryItem } from "./library";
import "./styles.css";

function PaletteItem({ kind, add }: { kind: ComponentKind; add: () => void }) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `palette:${kind}`,
    data: { kind },
  });
  return (
    <div
      className="interface-palette-item"
      ref={setNodeRef}
      style={{ opacity: isDragging ? 0.4 : 1 }}
    >
      <button
        className="interface-drag"
        aria-label={`Kéo ${components[kind]}`}
        {...attributes}
        {...listeners}
      >
        <HolderOutlined />{" "}
        <span>
          {controlNames[kind]}
          <small className="interface-control-description">
            {components[kind]}
          </small>
        </span>
      </button>
      <Button
        type="text"
        size="small"
        icon={<PlusOutlined />}
        aria-label={`Thêm ${components[kind]}`}
        onClick={add}
      />
    </div>
  );
}
function SavedComponent({ item, add }: { item: LibraryItem; add: () => void }) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `template:${item.id}`,
    data: { templateId: item.id },
  });
  return (
    <div
      className="interface-palette-item"
      ref={setNodeRef}
      style={{ opacity: isDragging ? 0.4 : 1 }}
    >
      <button
        className="interface-drag"
        aria-label={`Kéo component ${item.config.title}`}
        {...attributes}
        {...listeners}
      >
        <HolderOutlined /> {item.config.title}{" "}
        <small>({item.config.fields.length} trường)</small>
      </button>
      <Button
        type="text"
        size="small"
        icon={<PlusOutlined />}
        aria-label={`Thêm component ${item.config.title}`}
        onClick={add}
      />
    </div>
  );
}
function FieldCard({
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
  resize: (span: number) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [draftSpan, setDraftSpan] = useState<number>();
  const span = draftSpan ?? fieldSpan(field, columns);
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
        <div inert style={{ pointerEvents: "none" }}>
          <ControlPreview field={field} />
        </div>
      </div>
      <small>
        {controlNames[field.kind]} · {field.name}
      </small>
      {columns > 1 && (
        <ResizeHandle
          horizontal
          label={`Kéo giãn ${field.title}`}
          read={() => ({ width: fieldSpan(field, columns), height: 1 })}
          bounds={() => {
            const grid = cardRef.current?.parentElement;
            const style = grid ? getComputedStyle(grid) : undefined;
            const gap = Number.parseFloat(style?.columnGap ?? "12") || 12;
            const padding =
              (Number.parseFloat(style?.paddingLeft ?? "0") || 0) +
              (Number.parseFloat(style?.paddingRight ?? "0") || 0);
            return {
              min: { width: 1, height: 1 },
              max: { width: columns, height: 1 },
              pixelsPerUnit:
                ((grid?.clientWidth ?? 600) - padding + gap) / columns,
            };
          }}
          preview={(size) => setDraftSpan(size?.width)}
          commit={(size) => resize(size.width)}
        />
      )}
    </div>
  );
}
function Canvas({
  children,
  columns,
  size,
  resize,
}: {
  children: React.ReactNode;
  columns: number;
  size?: Size;
  resize: (size: Size) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas" });
  const frame = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Size>();
  const shown = draft ?? size;
  return (
    <div
      ref={frame}
      className="interface-canvas-frame"
      style={{ width: shown?.width ?? "100%" }}
    >
      <div
        ref={setNodeRef}
        className={`interface-canvas ${isOver ? "is-over" : ""}`}
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          minHeight: shown?.height ?? 420,
        }}
      >
        {children}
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
        commit={resize}
      />
    </div>
  );
}
function download(value: unknown, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function InterfaceEditor({
  item,
  savedInitially,
  templates,
  onSave,
  onBack,
  onSaveComponent,
}: {
  item: LibraryItem;
  savedInitially: boolean;
  templates: LibraryItem[];
  onSave: (config: DesignerConfig) => boolean;
  onBack: () => void;
  onSaveComponent: (config: DesignerConfig) => boolean;
}) {
  const [history, setHistory] = useState<{
    past: DesignerConfig[];
    current: DesignerConfig;
    future: DesignerConfig[];
  }>({ past: [], current: item.config, future: [] });
  const config = history.current;
  const isControl = item.kind === "component";
  const [saved, setSaved] = useState<string | undefined>(
    savedInitially ? JSON.stringify(item.config) : undefined,
  );
  const [componentDraft, setComponentDraft] = useState<DesignerConfig>();
  const [dragLabel, setDragLabel] = useState<string>();
  const [selected, setSelected] = useState<string | undefined>(
    item.kind === "component" ? item.config.fields[0]?.id : undefined,
  );
  const [modal, setModal] = useState<"preview" | "json">();
  const [msg, context] = message.useMessage();
  const fileInput = useRef<HTMLInputElement>(null);
  const selectedItem = config.fields.find((item) => item.id === selected);
  const field =
    selectedItem && !isBlock(selectedItem) ? selectedItem : undefined;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const dirty = saved !== JSON.stringify(config);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function change(next: DesignerConfig) {
    setHistory((previous) => ({
      past: [...previous.past, previous.current].slice(-50),
      current: next,
      future: [],
    }));
  }
  function add(kind: ComponentKind, at = config.fields.length) {
    if (isControl) {
      const control = makeField(kind);
      change({ ...config, columns: 1, fields: [control] });
      setSelected(control.id);
      return;
    }
    if (config.fields.length >= 100) {
      msg.warning("Mỗi biểu mẫu tối đa 100 component.");
      return;
    }
    const item = makeField(kind),
      fields = [...config.fields];
    fields.splice(at, 0, item);
    change({ ...config, fields });
    setSelected(item.id);
  }
  function patch(values: Partial<DesignerField>) {
    change({
      ...config,
      fields: config.fields.map((item) =>
        item.id === selected && !isBlock(item) ? { ...item, ...values } : item,
      ),
    });
  }
  function move(id: string, target: number) {
    const source = config.fields.findIndex((item) => item.id === id);
    if (
      source >= 0 &&
      target >= 0 &&
      target < config.fields.length &&
      source !== target
    )
      change({ ...config, fields: arrayMove(config.fields, source, target) });
  }
  function onDragEnd({ active, over }: DragEndEvent) {
    setDragLabel(undefined);
    if (!over) return;
    const index = config.fields.findIndex((item) => item.id === over.id);
    if (active.data.current?.templateId) {
      const template = templates.find(
        (entry) => entry.id === active.data.current?.templateId,
      );
      if (template)
        addTemplate(template, index < 0 ? config.fields.length : index);
    } else if (active.data.current?.kind)
      add(
        active.data.current.kind as ComponentKind,
        index < 0 ? config.fields.length : index,
      );
    else move(String(active.id), index < 0 ? config.fields.length - 1 : index);
  }
  function addTemplate(template: LibraryItem, at = config.fields.length) {
    if (item.kind === "component") {
      const fields = copyFields(template.config).slice(0, 1);
      change({ ...config, columns: 1, fields });
      setSelected(fields[0]?.id);
      return;
    }
    if (config.fields.length + template.config.fields.length > 100) {
      msg.warning("Mỗi giao diện tối đa 100 trường.");
      return;
    }
    const inserted = copyFields(template.config),
      fields = [...config.fields];
    fields.splice(at, 0, ...inserted);
    change({ ...config, fields });
    setSelected(inserted[0]?.id);
  }
  async function importFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 200000)
        throw Error("Tệp cấu hình không được vượt quá 200 KB.");
      const next = parseConfig(JSON.parse(await file.text()));
      if (item.kind === "component" && next.fields.length !== 1)
        throw Error(
          "Cấu hình component phải chứa đúng một control Ant Design.",
        );
      change(next);
      setSelected(undefined);
      msg.success("Đã nhập cấu hình. Bấm Lưu cấu hình để giữ thay đổi.");
    } catch (error) {
      msg.error(
        error instanceof Error ? error.message : "Không đọc được cấu hình.",
      );
    }
  }
  return (
    <div className="interface-designer">
      {context}
      <div className="interface-toolbar">
        <div>
          <Popconfirm
            title="Bỏ các thay đổi chưa lưu và về danh sách?"
            disabled={!dirty}
            onConfirm={onBack}
          >
            <Button
              onClick={() => {
                if (!dirty) onBack();
              }}
            >
              Danh sách
            </Button>
          </Popconfirm>{" "}
          <Tag>
            {item.kind === "interface"
              ? "Thiết kế giao diện"
              : "Thiết kế component"}
          </Tag>
          <Tag color={dirty ? "orange" : "green"}>
            {dirty ? "Chưa lưu" : "Đã đồng bộ bản lưu"}
          </Tag>
          <span>{config.fields.length} component</span>
        </div>
        <Space wrap>
          <Button
            disabled={!history.past.length}
            onClick={() =>
              setHistory((h) => ({
                past: h.past.slice(0, -1),
                current: h.past[h.past.length - 1],
                future: [h.current, ...h.future],
              }))
            }
          >
            Hoàn tác
          </Button>
          <Button
            disabled={!history.future.length}
            onClick={() =>
              setHistory((h) => ({
                past: [...h.past, h.current],
                current: h.future[0],
                future: h.future.slice(1),
              }))
            }
          >
            Làm lại
          </Button>
          <Button onClick={() => fileInput.current?.click()}>Nhập JSON</Button>
          <Button onClick={() => download(config, "cau-hinh-giao-dien.json")}>
            Xuất cấu hình
          </Button>
          <Button onClick={() => setModal("json")}>Formily Schema</Button>
          <Button
            disabled={!config.fields.length}
            onClick={() => setModal("preview")}
          >
            Xem trước
          </Button>
          <Button
            type="primary"
            onClick={() => {
              if (onSave(config)) {
                setSaved(JSON.stringify(config));
              }
            }}
          >
            {item.kind === "interface" ? "Lưu cấu hình" : "Lưu component"}
          </Button>
        </Space>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            void importFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      <p className="interface-help">
        {item.kind === "component"
          ? "Chọn một control Ant Design bên trái, chỉnh thuộc tính rồi lưu thành mẫu dùng lại. Chọn control khác sẽ thay thế control hiện tại."
          : "Kéo các control Ant Design vào giao diện hoặc bấm + để thêm. Chọn control để chỉnh thuộc tính."}{" "}
        Bản lưu chỉ có trên trình duyệt này.
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={(args) =>
          args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)
        }
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragLabel(undefined)}
        onDragStart={({ active }) =>
          setDragLabel(
            active.data.current?.kind
              ? controlNames[active.data.current.kind as ComponentKind]
              : templates.find(
                  (template) => template.id === active.data.current?.templateId,
                )?.config.title,
          )
        }
      >
        <div className="interface-workspace">
          <aside className="interface-panel">
            <h3>Control Ant Design</h3>
            <div className="interface-basic-controls">
              {(Object.keys(components) as ComponentKind[]).map((kind) => (
                <PaletteItem key={kind} kind={kind} add={() => add(kind)} />
              ))}
            </div>
            <h3>Mẫu control đã lưu</h3>
            {templates.length ? (
              templates.map((template) => (
                <SavedComponent
                  key={template.id}
                  item={template}
                  add={() => addTemplate(template)}
                />
              ))
            ) : (
              <p className="interface-help">
                Chưa có mẫu riêng. Chọn một control rồi lưu cấu hình vào thư
                viện.
              </p>
            )}
            <p className="interface-help">
              Bàn phím: chọn tay nắm, nhấn Space, dùng phím mũi tên rồi Space để
              thả. Escape để hủy.
            </p>
          </aside>
          <div className="interface-design-panel">
            <div className="interface-canvas-heading">
              <h3>{config.title || "Biểu mẫu mới"}</h3>
              <Popconfirm
                title="Xóa tất cả component?"
                onConfirm={() => {
                  change({ ...config, fields: [] });
                  setSelected(undefined);
                }}
              >
                <Button danger size="small" disabled={!config.fields.length}>
                  Xóa tất cả
                </Button>
              </Popconfirm>
            </div>
            <SortableContext
              items={config.fields.map((item) => item.id)}
              strategy={rectSortingStrategy}
            >
              <Canvas
                columns={config.columns}
                size={config.canvasSize}
                resize={(canvasSize) => change({ ...config, canvasSize })}
              >
                {!config.fields.length && (
                  <div className="interface-empty">
                    <Empty description="Kéo component vào đây để bắt đầu" />
                  </div>
                )}
                {config.fields.map((item, index) =>
                  isBlock(item) ? null : (
                    <FieldCard
                      key={item.id}
                      field={item}
                      columns={config.columns}
                      resize={(columnSpan) =>
                        change({
                          ...config,
                          fields: config.fields.map((field) =>
                            field.id === item.id
                              ? { ...field, columnSpan, fullWidth: false }
                              : field,
                          ),
                        })
                      }
                      selected={item.id === selected}
                      select={() => setSelected(item.id)}
                      first={index === 0}
                      last={index === config.fields.length - 1}
                      move={(offset) => move(item.id, index + offset)}
                      remove={() => {
                        change({
                          ...config,
                          fields: config.fields.filter((f) => f.id !== item.id),
                        });
                        if (selected === item.id) setSelected(undefined);
                      }}
                      duplicate={() => {
                        if (isControl) {
                          msg.info("Mỗi mẫu component chỉ chứa một control.");
                          return;
                        }
                        if (config.fields.length >= 100) {
                          msg.warning("Mỗi biểu mẫu tối đa 100 component.");
                          return;
                        }
                        const copy = {
                          ...item,
                          ...(({ id, name }) => ({ id, name }))(
                            makeField(item.kind),
                          ),
                          title: `${item.title.slice(0, 110)} (bản sao)`,
                        };
                        const fields = [...config.fields];
                        fields.splice(index + 1, 0, copy);
                        change({ ...config, fields });
                        setSelected(copy.id);
                      }}
                    />
                  ),
                )}
              </Canvas>
            </SortableContext>
          </div>
          <aside className="interface-panel interface-settings">
            <h3>Cấu hình biểu mẫu</h3>
            <p className="interface-help">
              Kéo góc dưới bên phải để đổi kích thước giao diện. Kéo cạnh phải
              của control để đổi số cột chiếm chỗ.
            </p>
            <label htmlFor="interface-width-px">
              Chiều rộng giao diện (px)
            </label>
            <InputNumber
              id="interface-width-px"
              min={240}
              max={1920}
              precision={0}
              value={config.canvasSize?.width}
              placeholder="Tự động"
              onChange={(width) => {
                if (width !== null)
                  change({
                    ...config,
                    canvasSize: {
                      width,
                      height: config.canvasSize?.height ?? 420,
                    },
                  });
              }}
            />
            <label htmlFor="interface-height-px">
              Chiều cao tối thiểu (px)
            </label>
            <InputNumber
              id="interface-height-px"
              min={240}
              max={1600}
              precision={0}
              value={config.canvasSize?.height ?? 420}
              onChange={(height) => {
                if (height !== null)
                  change({
                    ...config,
                    canvasSize: {
                      width: config.canvasSize?.width ?? 600,
                      height,
                    },
                  });
              }}
            />
            <Button
              disabled={!config.canvasSize}
              onClick={() => change({ ...config, canvasSize: undefined })}
            >
              Kích thước tự động
            </Button>
            <label htmlFor="interface-title">Tên biểu mẫu</label>
            <Input
              id="interface-title"
              maxLength={120}
              value={config.title}
              onChange={(e) => change({ ...config, title: e.target.value })}
            />
            <label htmlFor="interface-columns">Số cột</label>
            <Select
              id="interface-columns"
              value={config.columns}
              options={[1, 2, 3].map((value) => ({
                value,
                label: `${value} cột`,
              }))}
              onChange={(columns) => change({ ...config, columns })}
            />
            <h3>Thuộc tính component</h3>
            {field ? (
              <>
                <Tag>{controlNames[field.kind]}</Tag>
                <Button
                  onClick={() =>
                    setComponentDraft({
                      ...config,
                      title: field.title,
                      fields: [field],
                    })
                  }
                >
                  Lưu trường thành component
                </Button>
                <label htmlFor="interface-field-title">Nhãn hiển thị</label>
                <Input
                  id="interface-field-title"
                  value={field.title}
                  maxLength={120}
                  onChange={(e) => patch({ title: e.target.value })}
                />
                <label htmlFor="interface-field-name">Tên trường dữ liệu</label>
                <Input
                  key={field.id + field.name}
                  id="interface-field-name"
                  defaultValue={field.name}
                  maxLength={64}
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name === field.name) return;
                    if (
                      !validName(name) ||
                      allFields(config).some(
                        (f) => f.id !== field.id && f.name === name,
                      )
                    ) {
                      msg.warning(
                        "Tên phải duy nhất, bắt đầu bằng chữ, chỉ chứa chữ không dấu, số và dấu gạch dưới.",
                      );
                      e.target.value = field.name;
                      return;
                    }
                    patch({ name });
                  }}
                />
                <label htmlFor="interface-placeholder">Gợi ý nhập liệu</label>
                <Input
                  id="interface-placeholder"
                  value={field.placeholder}
                  maxLength={300}
                  onChange={(e) => patch({ placeholder: e.target.value })}
                />
                <div className="interface-setting-row">
                  <label htmlFor="interface-required">Bắt buộc</label>
                  <Switch
                    id="interface-required"
                    checked={field.required}
                    onChange={(required) => patch({ required })}
                  />
                </div>
                <div className="interface-setting-row">
                  <label htmlFor="interface-width">Chiếm toàn bộ hàng</label>
                  <Switch
                    id="interface-width"
                    checked={field.fullWidth}
                    onChange={(fullWidth) =>
                      patch({ fullWidth, columnSpan: undefined })
                    }
                  />
                </div>
                <label htmlFor="interface-span">
                  Chiều rộng control (số cột)
                </label>
                <Select
                  id="interface-span"
                  value={fieldSpan(field, config.columns)}
                  options={Array.from({ length: config.columns }, (_, i) => ({
                    value: i + 1,
                    label: `${i + 1} / ${config.columns} cột`,
                  }))}
                  onChange={(columnSpan) =>
                    patch({ columnSpan, fullWidth: false })
                  }
                />
                {hasOptions(field.kind) && (
                  <>
                    <label htmlFor="interface-options">
                      Lựa chọn (mỗi dòng một giá trị)
                    </label>
                    <Input.TextArea
                      id="interface-options"
                      rows={5}
                      value={field.options.join("\n")}
                      onChange={(e) =>
                        patch({
                          options: e.target.value
                            .split("\n")
                            .slice(0, 100)
                            .map((s) => s.slice(0, 200)),
                        })
                      }
                    />
                  </>
                )}
              </>
            ) : (
              <p className="interface-help">
                Chọn một component trong vùng thiết kế để chỉnh sửa.
              </p>
            )}
          </aside>
        </div>
        <DragOverlay>
          {dragLabel ? (
            <div className="interface-palette-item interface-drag-overlay">
              <HolderOutlined /> {dragLabel}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <Modal
        title={modal === "preview" ? config.title : "Formily JSON Schema"}
        open={!!modal}
        onCancel={() => setModal(undefined)}
        footer={
          modal === "json" ? (
            <Button
              onClick={() => download(toSchema(config), "formily-schema.json")}
            >
              Tải schema
            </Button>
          ) : null
        }
        width={900}
        destroyOnHidden
      >
        {modal === "preview" && (
          <Renderer key={JSON.stringify(config)} config={config} />
        )}
        {modal === "json" && (
          <>
            <p>
              Schema sử dụng các component Grid và Cell trong Renderer. Dùng
              “Xuất cấu hình” để có tệp nhập lại vào trình thiết kế.
            </p>
            <pre className="interface-json">
              {JSON.stringify(toSchema(config), null, 2)}
            </pre>
          </>
        )}
      </Modal>
      <Modal
        title="Lưu component vào thư viện"
        open={!!componentDraft}
        onCancel={() => setComponentDraft(undefined)}
        okText="Lưu component"
        cancelText="Hủy"
        onOk={() => {
          if (componentDraft && onSaveComponent(componentDraft))
            setComponentDraft(undefined);
        }}
      >
        <label htmlFor="saved-component-name">Tên component</label>
        <Input
          id="saved-component-name"
          maxLength={120}
          value={componentDraft?.title ?? ""}
          onChange={(event) =>
            setComponentDraft((draft) =>
              draft ? { ...draft, title: event.target.value } : draft,
            )
          }
        />
        <p>
          Lưu cấu hình control này để kéo thả vào các giao diện khác. Mỗi lần
          thêm tạo một bản sao độc lập.
        </p>
      </Modal>
    </div>
  );
}
