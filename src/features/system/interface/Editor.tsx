import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Button, Input, Modal, Popconfirm, Space, Tag, message } from "antd";
import { AppstoreOutlined, ApartmentOutlined } from "@ant-design/icons";
import {
  ComponentTreeWidget,
  CompositePanel,
  Designer,
  OutlineTreeWidget,
  SettingsPanel,
  StudioPanel,
  Viewport,
  ViewportPanel,
  Workspace,
  WorkspacePanel,
} from "@designable-next/react";
import { reaction } from "@formily/reactive";
import {
  allFields,
  fieldLabel,
  isBlock,
  isContent,
  makeWidget,
  MAX_FIELDS,
  parseConfig,
  toSchema,
  type DesignerBlock,
  type DesignerConfig,
  type DesignerItem,
  type InputField,
} from "./model";
import { Renderer } from "./Renderer";
import { Settings, type ContentEdit } from "./Settings";
import {
  copyFields,
  instantiate,
  toComponentConfig,
  toInterfaceConfig,
  type LibraryItem,
} from "./library";
import { Item, Page } from "./designable/canvas";
import { EditorContext, useEditor } from "./designable/context";
import {
  arrange,
  cancelDrag,
  createEditorEngine,
  editorOperation,
  syncTree,
  watchTree,
  WORKSPACE,
  type TreeEntry,
  type WidgetKind,
} from "./designable/engine";
import { Palette } from "./designable/Palette";
import "./styles.css";

const canvasComponents = { Page, Item };
const itemName = (item: DesignerItem) =>
  isBlock(item) ? `Khối ${item.title}` : fieldLabel(item);
function OutlineTitle({ id }: { id: string }) {
  const { config } = useEditor();
  const item = config.fields.find((entry) => entry.id === id);
  return <span>{item ? itemName(item) : config.title || "Trang"}</span>;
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
  const [selected, setSelected] = useState<string | undefined>(
    isComponent ? item.config.fields[0]?.id : undefined,
  );
  const [modal, setModal] = useState<"preview" | "json">();
  const [msg, context] = message.useMessage();
  const fileInput = useRef<HTMLInputElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [engine] = useState(createEditorEngine);
  const { tree, selection } = editorOperation(engine);
  const selectedItem = config.fields.find((entry) => entry.id === selected);
  const widgetCount = allFields(config).length;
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
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") cancelDrag(engine);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [engine]);
  // The element in use may disappear or belong to another widget; from the
  // canvas itself, shortcuts always reach the selected one.
  const focusStage = () => stage.current?.focus({ preventScroll: true });
  function changeFrom(edit: (config: DesignerConfig) => DesignerConfig) {
    setHistory((previous) => {
      const current = edit(previous.current);
      return current === previous.current
        ? previous
        : {
            past: [...previous.past, previous.current].slice(-50),
            current,
            future: [],
          };
    });
  }
  const change = (next: DesignerConfig) => changeFrom(() => next);
  const undo = () =>
    setHistory((h) =>
      h.past.length
        ? {
            past: h.past.slice(0, -1),
            current: h.past[h.past.length - 1],
            future: [h.current, ...h.future],
          }
        : h,
    );
  const redo = () =>
    setHistory((h) =>
      h.future.length
        ? {
            past: [...h.past, h.current],
            current: h.future[0],
            future: h.future.slice(1),
          }
        : h,
    );
  function hasRoom(count: number) {
    if (widgetCount + count <= MAX_FIELDS) return true;
    msg.warning(
      count > 1
        ? "Mỗi giao diện tối đa 100 trường."
        : "Mỗi biểu mẫu tối đa 100 widget.",
    );
    return false;
  }
  function newWidget(kind: WidgetKind): DesignerItem {
    const added = makeWidget(kind);
    return isComponent && !added.fullWidth
      ? { ...added, columnSpan: 6 }
      : added;
  }
  const fromTemplate = (template: LibraryItem) =>
    isComponent
      ? copyFields(toComponentConfig(template.config))
      : instantiate(template.config);
  function copyOf(source: DesignerItem): DesignerItem {
    const [copy] = copyFields({ ...config, fields: [source] });
    return isContent(copy)
      ? copy
      : { ...copy, title: `${copy.title.slice(0, 110)} (bản sao)` };
  }
  function followTree(entries: TreeEntry[]) {
    if (
      entries.length === config.fields.length &&
      entries.every((entry, index) => entry.id === config.fields[index].id)
    )
      return;
    const created: Record<string, DesignerItem[]> = {};
    for (const { id, source } of entries) {
      if (!source || config.fields.some((entry) => entry.id === id)) continue;
      let items: DesignerItem[] = [];
      if ("kind" in source) items = [newWidget(source.kind)];
      else if ("template" in source) {
        const template = templates.find((t) => t.id === source.template);
        if (template) items = fromTemplate(template);
      } else {
        const original = config.fields.find((f) => f.id === source.copyOf);
        if (original) {
          items = [copyOf(original)];
          setSelected(id);
        }
      }
      // The dropped node becomes the first item, so it stays selected.
      created[id] = items.map((entry, index) =>
        index ? entry : { ...entry, id },
      );
    }
    const count = allFields({
      ...config,
      fields: Object.values(created).flat(),
    }).length;
    if (count && !hasRoom(count)) {
      syncTree(tree, config.fields);
      return;
    }
    changeFrom((current) => ({
      ...current,
      fields: arrange(current.fields, entries, created),
    }));
    focusStage();
  }
  function insert(items: DesignerItem[], at = config.fields.length) {
    if (!hasRoom(allFields({ ...config, fields: items }).length)) return;
    const fields = [...config.fields];
    fields.splice(at, 0, ...items);
    change({ ...config, fields });
    setSelected(items[0]?.id);
  }
  function patchItem(
    id: string,
    values: Partial<InputField> | Pick<DesignerBlock, "title">,
  ) {
    change({
      ...config,
      fields: config.fields.map((entry) =>
        entry.id === id ? ({ ...entry, ...values } as DesignerItem) : entry,
      ),
    });
  }
  // Works on the latest state, so a finished upload cannot undo newer edits.
  function updateContent(id: string, edit: ContentEdit) {
    const apply = <T extends DesignerItem>(entry: T): T =>
      entry.id === id && isContent(entry)
        ? { ...entry, content: edit(entry.content) }
        : entry;
    changeFrom((current) =>
      allFields(current).some((field) => field.id === id)
        ? {
            ...current,
            fields: current.fields.map((entry) =>
              isBlock(entry)
                ? { ...entry, fields: entry.fields.map(apply) }
                : apply(entry),
            ),
          }
        : current,
    );
  }
  const index = selectedItem ? config.fields.indexOf(selectedItem) : -1;
  const actions = {
    move(offset: number) {
      const target = index + offset;
      if (!selectedItem || target < 0 || target >= config.fields.length) return;
      const fields = config.fields.filter((entry) => entry !== selectedItem);
      fields.splice(target, 0, selectedItem);
      change({ ...config, fields });
    },
    duplicate() {
      if (selectedItem) insert([copyOf(selectedItem)], index + 1);
    },
    remove() {
      if (!selectedItem) return;
      change({
        ...config,
        fields: config.fields.filter((entry) => entry !== selectedItem),
      });
      // The neighbour is next, as when removing in Designable.
      setSelected((config.fields[index - 1] ?? config.fields[index + 1])?.id);
    },
  };
  function onShortcut(event: KeyboardEvent) {
    // Dialogs opened from here are children for React, not on the page.
    if (!event.currentTarget.contains(event.target as Node)) return;
    const target = event.target as Element;
    // Not from the buttons and the resize handle of the page as a whole.
    const onWidget =
      target === stage.current ||
      !!target.closest(".interface-field, .dn-aux-helpers");
    const control = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    let act: (() => void) | undefined;
    if (control && key === "z") act = event.shiftKey ? redo : undo;
    else if (control && key === "y") act = redo;
    else if (!onWidget) return;
    else if (control && key === "d") act = actions.duplicate;
    else if (event.altKey && key === "arrowup") act = () => actions.move(-1);
    else if (event.altKey && key === "arrowdown") act = () => actions.move(1);
    else if (!control && (key === "delete" || key === "backspace"))
      act = actions.remove;
    if (!act) return;
    event.preventDefault();
    act();
    focusStage();
  }
  // The design leads. The tree follows it after every change, and reports back
  // what the user drags, copies or removes in it.
  const onTreeChange = useRef<(entries: TreeEntry[]) => void>(() => {});
  useLayoutEffect(() => {
    onTreeChange.current = followTree;
    syncTree(tree, config.fields);
    const target = selectedItem?.id ?? tree.id;
    if (selection.selected[0] !== target) selection.select(target);
  });
  useEffect(
    () => watchTree(tree, (entries) => onTreeChange.current(entries)),
    [tree],
  );
  useEffect(
    () =>
      reaction(
        () => selection.selected[0],
        (id) => setSelected(id === tree.id ? undefined : id),
      ),
    [selection, tree],
  );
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
          <Button disabled={!history.past.length} onClick={undo}>
            Hoàn tác
          </Button>
          <Button disabled={!history.future.length} onClick={redo}>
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
          ? "Kéo các widget Ant Design vào component hoặc bấm + để thêm. Kéo góc widget để đổi kích thước, rồi lưu để dùng lại."
          : "Kéo widget Ant Design hoặc component đã lưu vào giao diện, hoặc bấm + để thêm. Chọn widget hoặc khối để chỉnh thuộc tính."}{" "}
        Bản lưu chỉ có trên trình duyệt này.
      </p>
      <EditorContext.Provider
        value={{
          config,
          isComponent,
          selected,
          select: setSelected,
          resizeCanvas: (canvasSize) => change({ ...config, canvasSize }),
          resizeItem: (entry, size) =>
            patchItem(entry.id, {
              ...size,
              ...(size.columnSpan ? { fullWidth: false } : {}),
            }),
        }}
      >
        <Designer engine={engine} position="relative">
          <StudioPanel className="interface-studio">
            <CompositePanel>
              <CompositePanel.Item
                title="Widget"
                icon={
                  <button
                    type="button"
                    className="interface-tab"
                    aria-label="Danh sách widget"
                  >
                    <AppstoreOutlined />
                  </button>
                }
              >
                <Palette
                  templates={templates}
                  add={(kind) => insert([newWidget(kind)])}
                  addTemplate={(template) => insert(fromTemplate(template))}
                />
              </CompositePanel.Item>
              <CompositePanel.Item
                title="Cấu trúc"
                icon={
                  <button
                    type="button"
                    className="interface-tab"
                    aria-label="Cấu trúc trang"
                  >
                    <ApartmentOutlined />
                  </button>
                }
              >
                <OutlineTreeWidget
                  renderTitle={(node) => <OutlineTitle id={node.id} />}
                />
              </CompositePanel.Item>
            </CompositePanel>
            <div
              ref={stage}
              className="interface-stage"
              tabIndex={-1}
              onKeyDown={onShortcut}
            >
              <Workspace id={WORKSPACE}>
                <WorkspacePanel>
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
                      <Button
                        danger
                        size="small"
                        disabled={!config.fields.length}
                      >
                        Xóa tất cả
                      </Button>
                    </Popconfirm>
                  </div>
                  <ViewportPanel>
                    {/* Its own tips are in English and break in React's strict mode. */}
                    <Viewport placeholder={<span />}>
                      <ComponentTreeWidget components={canvasComponents} />
                    </Viewport>
                  </ViewportPanel>
                </WorkspacePanel>
              </Workspace>
            </div>
            <SettingsPanel title="Thuộc tính">
              <Settings
                config={config}
                item={selectedItem}
                isComponent={isComponent}
                actions={actions}
                change={change}
                patchItem={patchItem}
                updateContent={updateContent}
                saveAsComponent={(field) =>
                  setComponentDraft({
                    ...config,
                    title: fieldLabel(field),
                    fields: [field],
                  })
                }
                warn={(text) => msg.warning(text)}
              />
            </SettingsPanel>
          </StudioPanel>
        </Designer>
      </EditorContext.Provider>{" "}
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
