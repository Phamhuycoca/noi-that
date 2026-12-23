import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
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
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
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
import { HolderOutlined, PlusOutlined } from "@ant-design/icons";
import {
  components,
  fieldLabel,
  isContent,
  kindName,
  makeWidget,
  hasOptions,
  allFields,
  isBlock,
  fieldSpan,
  MAX_FIELDS,
  MAX_HEIGHT,
  MIN_HEIGHT,
  minSpan,
  gridGap,
  parseConfig,
  toSchema,
  validName,
  type ComponentKind,
  type DesignerConfig,
  type ContentField,
  type InputField,
  type DesignerBlock,
  type DesignerItem,
} from "./model";
import { Renderer } from "./Renderer";
import { contentKinds, type ContentKind } from "./content";
import { ContentSettings } from "./ContentSettings";
import { BlockCard } from "./BlockCard";
import { FieldCard } from "./FieldCard";
import { ResizeHandle, type Size } from "./ResizeHandle";
import {
  copyFields,
  instantiate,
  toComponentConfig,
  toInterfaceConfig,
  type LibraryItem,
} from "./library";
import "./styles.css";

type WidgetKind = ComponentKind | ContentKind;
const isContentKind = (kind: WidgetKind): kind is ContentKind =>
  Object.hasOwn(contentKinds, kind);
function PaletteItem({ kind, add }: { kind: WidgetKind; add: () => void }) {
  const name = isContentKind(kind) ? contentKinds[kind] : components[kind];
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
        aria-label={`Kéo ${name}`}
        {...attributes}
        {...listeners}
      >
        <HolderOutlined />{" "}
        <span>
          {kindName(kind)}
          {!isContentKind(kind) && (
            <small className="interface-control-description">{name}</small>
          )}
        </span>
      </button>
      <Button
        type="text"
        size="small"
        icon={<PlusOutlined />}
        aria-label={`Thêm ${name}`}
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
        <small>({allFields(item.config).length} widget)</small>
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
          columnGap: gridGap(columns),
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
// Remounted per widget, so half-typed text never moves to another one.
function ContentPanel({
  field,
  update,
}: {
  field: ContentField;
  update: (
    id: string,
    edit: (content: ContentField["content"]) => ContentField["content"],
  ) => void;
}) {
  return (
    <ContentSettings
      key={field.id}
      kind={field.kind}
      content={field.content}
      update={(edit) => update(field.id, edit as Parameters<typeof update>[1])}
    />
  );
}
function spanOptions(
  item: Parameters<typeof fieldSpan>[0],
  columns: DesignerConfig["columns"],
) {
  const first = Math.min(minSpan(columns), fieldSpan(item, columns));
  return Array.from({ length: columns - first + 1 }, (_, i) => ({
    value: first + i,
    label: `${first + i} / ${columns} cột`,
  }));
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
  publishControls,
}: {
  publishControls?: (dirty: boolean) => ReactNode;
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
  }>(() => ({
    past: [],
    current:
      item.kind === "component" ? toComponentConfig(item.config) : item.config,
    future: [],
  }));
  const config = history.current;
  const isComponent = item.kind === "component";
  const [saved, setSaved] = useState<string | undefined>(
    savedInitially ? JSON.stringify(config) : undefined,
  );
  const [componentDraft, setComponentDraft] = useState<DesignerConfig>();
  const [dragLabel, setDragLabel] = useState<string>();
  const [selected, setSelected] = useState<string | undefined>(
    item.kind === "component" ? item.config.fields[0]?.id : undefined,
  );
  const [inner, setInner] = useState<string>();
  const [modal, setModal] = useState<"preview" | "json">();
  const [msg, context] = message.useMessage();
  const fileInput = useRef<HTMLInputElement>(null);
  const selectedItem = config.fields.find((item) => item.id === selected);
  const block =
    selectedItem && isBlock(selectedItem) ? selectedItem : undefined;
  const field =
    selectedItem && !isBlock(selectedItem) ? selectedItem : undefined;
  const blockContents = block?.fields.filter(isContent) ?? [];
  const innerContent =
    blockContents.find((item) => item.id === inner) ?? blockContents[0];
  const widgetCount = allFields(config).length;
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
  function hasRoom(count: number) {
    if (widgetCount + count <= MAX_FIELDS) return true;
    msg.warning(
      count > 1
        ? "Mỗi giao diện tối đa 100 trường."
        : "Mỗi biểu mẫu tối đa 100 widget.",
    );
    return false;
  }
  function add(kind: WidgetKind, at = config.fields.length) {
    if (!hasRoom(1)) return;
    const added = makeWidget(kind),
      fields = [...config.fields];
    if (isComponent && !added.fullWidth) added.columnSpan = 6;
    fields.splice(at, 0, added);
    change({ ...config, fields });
    setSelected(added.id);
  }
  function patchItem(
    id: string | undefined,
    values: Partial<InputField> | Pick<DesignerBlock, "title">,
  ) {
    change({
      ...config,
      fields: config.fields.map((item) =>
        item.id === id ? ({ ...item, ...values } as DesignerItem) : item,
      ),
    });
  }
  // Works on the latest state, so a finished upload cannot undo newer edits.
  function updateContent(
    id: string,
    edit: (content: ContentField["content"]) => ContentField["content"],
  ) {
    const apply = <T extends DesignerItem>(item: T): T =>
      item.id === id && isContent(item)
        ? { ...item, content: edit(item.content) }
        : item;
    setHistory((previous) => {
      if (!allFields(previous.current).some((field) => field.id === id))
        return previous;
      const fields = previous.current.fields.map((item) =>
        isBlock(item)
          ? { ...item, fields: item.fields.map(apply) }
          : apply(item),
      );
      return {
        past: [...previous.past, previous.current].slice(-50),
        current: { ...previous.current, fields },
        future: [],
      };
    });
  }
  const patch = (values: Partial<InputField>) => patchItem(selected, values);
  function duplicate(source: DesignerItem, index: number) {
    if (!hasRoom(isBlock(source) ? source.fields.length : 1)) return;
    const [copy] = copyFields({ ...config, fields: [source] });
    if (!isContent(copy)) copy.title = `${copy.title.slice(0, 110)} (bản sao)`;
    const fields = [...config.fields];
    fields.splice(index + 1, 0, copy);
    change({ ...config, fields });
    setSelected(copy.id);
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
        active.data.current.kind as WidgetKind,
        index < 0 ? config.fields.length : index,
      );
    else move(String(active.id), index < 0 ? config.fields.length - 1 : index);
  }
  function addTemplate(template: LibraryItem, at = config.fields.length) {
    if (!hasRoom(allFields(template.config).length)) return;
    const inserted = isComponent
        ? copyFields(toComponentConfig(template.config))
        : instantiate(template.config),
      fields = [...config.fields];
    fields.splice(at, 0, ...inserted);
    change({ ...config, fields });
    setSelected(inserted[0]?.id);
  }
  async function importFile(file?: File) {
    if (!file) return;
    try {
      // The only backup of a draft, so any design that can be saved fits.
      if (file.size > 5_000_000)
        throw Error("Tệp cấu hình không được vượt quá 5 MB.");
      const next = parseConfig(JSON.parse(await file.text()));
      change(isComponent ? toComponentConfig(next) : toInterfaceConfig(next));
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
          <span>{widgetCount} widget</span>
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
      {publishControls?.(dirty)}
      <p className="interface-help">
        {item.kind === "component"
          ? "Kéo các widget Ant Design vào component hoặc bấm + để thêm. Kéo góc widget để đổi chiều rộng và chiều cao, rồi lưu để dùng lại."
          : "Kéo widget Ant Design hoặc component đã lưu vào giao diện, hoặc bấm + để thêm. Chọn widget hoặc khối để chỉnh thuộc tính."}{" "}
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
              ? kindName(active.data.current.kind as WidgetKind)
              : templates.find(
                  (template) => template.id === active.data.current?.templateId,
                )?.config.title,
          )
        }
      >
        <div className="interface-workspace">
          <aside className="interface-panel interface-palette">
            {(
              [
                ["Nội dung", Object.keys(contentKinds)],
                ["Nhập liệu", Object.keys(components)],
              ] as [string, WidgetKind[]][]
            ).map(([name, kinds]) => (
              <Fragment key={name}>
                <h3>{name}</h3>
                <div className="interface-basic-controls">
                  {kinds.map((kind) => (
                    <PaletteItem key={kind} kind={kind} add={() => add(kind)} />
                  ))}
                </div>
              </Fragment>
            ))}
            <h3>Component đã lưu</h3>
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
                Chưa có component nào. Tạo component hoặc lưu một widget vào thư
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
                title={
                  isComponent
                    ? "Xóa tất cả widget?"
                    : "Xóa tất cả widget và khối?"
                }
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
                    <Empty
                      description={
                        isComponent
                          ? "Kéo widget vào đây để bắt đầu"
                          : "Kéo widget hoặc component vào đây để bắt đầu"
                      }
                    />
                  </div>
                )}
                {config.fields.map((item, index) => {
                  const actions = {
                    columns: config.columns,
                    selected: item.id === selected,
                    select: () => setSelected(item.id),
                    first: index === 0,
                    last: index === config.fields.length - 1,
                    move: (offset: number) => move(item.id, index + offset),
                    remove: () => {
                      change({
                        ...config,
                        fields: config.fields.filter((f) => f.id !== item.id),
                      });
                      if (selected === item.id) setSelected(undefined);
                    },
                    duplicate: () => duplicate(item, index),
                    resize: (size: { columnSpan?: number; height?: number }) =>
                      patchItem(item.id, {
                        ...size,
                        ...(size.columnSpan ? { fullWidth: false } : {}),
                      }),
                  };
                  return isBlock(item) ? (
                    <BlockCard key={item.id} block={item} {...actions} />
                  ) : (
                    <FieldCard key={item.id} field={item} {...actions} />
                  );
                })}
              </Canvas>
            </SortableContext>
          </div>
          <aside className="interface-panel interface-settings">
            <h3>Cấu hình biểu mẫu</h3>
            <p className="interface-help">
              Kéo góc dưới bên phải của vùng thiết kế để đổi kích thước chung.
              Kéo góc của từng widget để đổi chiều rộng và chiều cao.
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
            {!isComponent && (
              <>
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
              </>
            )}
            <h3>{block ? "Thuộc tính khối" : "Thuộc tính widget"}</h3>
            {block ? (
              <>
                <Tag color="purple">{block.fields.length} widget</Tag>
                <label htmlFor="interface-block-title">
                  Tên khối (hiện trên biểu mẫu)
                </label>
                <Input
                  id="interface-block-title"
                  value={block.title}
                  maxLength={120}
                  onChange={(e) =>
                    patchItem(block.id, { title: e.target.value })
                  }
                />
                <div className="interface-setting-row">
                  <label htmlFor="interface-block-width">
                    Chiếm toàn bộ hàng
                  </label>
                  <Switch
                    id="interface-block-width"
                    checked={block.fullWidth}
                    onChange={(fullWidth) =>
                      patch({ fullWidth, columnSpan: undefined })
                    }
                  />
                </div>
                <label htmlFor="interface-block-span">
                  Chiều rộng khối (số cột)
                </label>
                <Select
                  id="interface-block-span"
                  value={fieldSpan(block, config.columns)}
                  options={spanOptions(block, config.columns)}
                  onChange={(columnSpan) =>
                    patch({ columnSpan, fullWidth: false })
                  }
                />
                {innerContent && (
                  <>
                    <h3>Nội dung trong khối</h3>
                    <label htmlFor="interface-inner">Widget cần sửa</label>
                    <Select
                      id="interface-inner"
                      value={innerContent.id}
                      options={blockContents.map((item, index) => ({
                        value: item.id,
                        label: `${index + 1}. ${kindName(item.kind)}: ${fieldLabel(item)}`,
                      }))}
                      onChange={setInner}
                    />
                    <ContentPanel field={innerContent} update={updateContent} />
                  </>
                )}
                <p className="interface-help">
                  {innerContent
                    ? "Muốn đổi kích thước, thứ tự hoặc ô nhập liệu, hãy sửa trong màn hình component rồi thêm lại khối."
                    : "Sửa widget trong màn hình component rồi thêm lại khối."}
                </p>
              </>
            ) : field ? (
              <>
                <Tag>{kindName(field.kind)}</Tag>
                <Button
                  onClick={() =>
                    setComponentDraft({
                      ...config,
                      title: fieldLabel(field),
                      fields: [field],
                    })
                  }
                >
                  Lưu trường thành component
                </Button>
                {isContent(field) ? (
                  <ContentPanel field={field} update={updateContent} />
                ) : (
                  <>
                    <label htmlFor="interface-field-title">Nhãn hiển thị</label>
                    <Input
                      id="interface-field-title"
                      value={field.title}
                      maxLength={120}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                    <label htmlFor="interface-field-name">
                      Tên trường dữ liệu
                    </label>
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
                            (f) =>
                              !isContent(f) &&
                              f.id !== field.id &&
                              f.name === name,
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
                    <label htmlFor="interface-placeholder">
                      Gợi ý nhập liệu
                    </label>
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
                  </>
                )}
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
                  Chiều rộng widget (số cột)
                </label>
                <Select
                  id="interface-span"
                  value={fieldSpan(field, config.columns)}
                  options={spanOptions(field, config.columns)}
                  onChange={(columnSpan) =>
                    patch({ columnSpan, fullWidth: false })
                  }
                />
                <label htmlFor="interface-field-height">
                  Chiều cao widget (px)
                </label>
                <InputNumber
                  id="interface-field-height"
                  min={MIN_HEIGHT}
                  max={MAX_HEIGHT}
                  precision={0}
                  value={field.height ?? null}
                  placeholder="Tự động"
                  onChange={(height) => patch({ height: height ?? undefined })}
                />
                <Button
                  disabled={field.height === undefined}
                  onClick={() => patch({ height: undefined })}
                >
                  Chiều cao tự động
                </Button>
                {!isContent(field) && hasOptions(field.kind) && (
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
                {isComponent ? "Chọn một widget" : "Chọn một widget hoặc khối"}{" "}
                trong vùng thiết kế để chỉnh sửa.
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
          Lưu cấu hình widget này để kéo thả vào các giao diện khác. Mỗi lần
          thêm tạo một bản sao độc lập.
        </p>
      </Modal>
    </div>
  );
}
