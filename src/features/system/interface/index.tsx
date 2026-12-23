import { useRef, useState } from "react";
import {
  Alert,
  Button,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Space,
  Tabs,
  Tag,
  message,
} from "antd";
import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import InterfaceEditor from "./Editor";
import { Renderer } from "./Renderer";
import {
  allFields,
  fieldLabel,
  parseConfig,
  type DesignerConfig,
} from "./model";
import {
  copyFields,
  emptyLibrary,
  loadLibrary,
  newItem,
  parseLibrary,
  toComponentConfig,
  type Library,
  type LibraryItem,
} from "./library";
import { homeTemplate } from "./homeTemplate";
import { post } from "./api";
import { PublishControls } from "./PublishControls";
import { PublishedPages } from "./PublishedPages";
import { usePages } from "./usePages";
import "./styles.css";

export default function InterfaceDesigner({ user }: { user: string }) {
  const [initial] = useState(() => {
    try {
      return { library: loadLibrary(user), error: false };
    } catch {
      return { library: emptyLibrary, error: true };
    }
  });
  const [library, setLibrary] = useState(initial.library);
  const latest = useRef(initial.library);
  const [tab, setTab] = useState<LibraryItem["kind"] | "published">(
    "interface",
  );
  const kind = tab === "component" ? "component" : "interface";
  const pageState = usePages();
  const livePage = (id: string) =>
    pageState.pages?.find((page) => page.mine && page.itemId === id);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LibraryItem>();
  const [preview, setPreview] = useState<LibraryItem>();
  const [msg, context] = message.useMessage();
  function persist(next: Library) {
    try {
      const validated = parseLibrary(next);
      localStorage.setItem(
        `orbit:interfaces:v2:${user}`,
        JSON.stringify(validated),
      );
      latest.current = validated;
      setLibrary(validated);
      return true;
    } catch {
      msg.error(
        "Không thể lưu thư viện. Kiểm tra dung lượng trình duyệt hoặc giới hạn 200 mục.",
      );
      return false;
    }
  }
  function save(entry: LibraryItem, config: DesignerConfig) {
    try {
      const validated = parseConfig(
        entry.kind === "component" ? toComponentConfig(config) : config,
      );
      validated.title = validated.title.trim();
      if (!validated.title) {
        msg.warning("Vui lòng nhập tên.");
        return false;
      }
      if (entry.kind === "component" && !validated.fields.length) {
        msg.warning("Component cần ít nhất một widget.");
        return false;
      }
      if (
        library.items.some(
          (other) =>
            other.id !== entry.id &&
            other.kind === entry.kind &&
            other.config.title.toLocaleLowerCase() ===
              validated.title.toLocaleLowerCase(),
        )
      ) {
        msg.warning("Tên đã tồn tại trong danh sách. Vui lòng chọn tên khác.");
        return false;
      }
      const record = {
        ...entry,
        config: validated,
        updatedAt: new Date().toISOString(),
      };
      const items = library.items.some((other) => other.id === record.id)
        ? library.items.map((other) =>
            other.id === record.id ? record : other,
          )
        : [record, ...library.items];
      if (!persist({ version: 2, items })) return false;
      msg.success(
        entry.kind === "interface"
          ? "Đã lưu giao diện."
          : "Đã lưu component vào thư viện.",
      );
      return true;
    } catch {
      msg.error("Cấu hình không hợp lệ.");
      return false;
    }
  }
  function duplicate(entry: LibraryItem) {
    let number = 1;
    let title: string;
    do {
      title = `${entry.config.title.slice(0, 100)} (bản sao ${number++})`;
    } while (
      library.items.some(
        (other) => other.kind === entry.kind && other.config.title === title,
      )
    );
    const config = { ...entry.config, title, fields: copyFields(entry.config) };
    save(newItem(entry.kind, config), config);
  }
  function startHome() {
    const config = homeTemplate();
    const taken = new Set(
      library.items
        .filter((entry) => entry.kind === "interface")
        .map((entry) => entry.config.title.toLocaleLowerCase()),
    );
    const name = config.title;
    for (let n = 2; taken.has(config.title.toLocaleLowerCase()); n++)
      config.title = `${name} ${n}`;
    setEditing(newItem("interface", config));
  }
  async function remove(entry: LibraryItem) {
    if (entry.kind === "interface") {
      // Never leave a page public without its owner noticing.
      // The page may also have been published from another tab or machine.
      const pages = await pageState.reload();
      const page = pages?.find((live) => live.mine && live.itemId === entry.id);
      try {
        if (!pages) throw Error("Không kiểm tra được trang đang đăng.");
        if (page) await post("pages/unpublish", { id: page.id });
      } catch (error) {
        msg.error(`Chưa xóa giao diện. ${(error as Error).message}`);
        return;
      }
      if (page) void pageState.reload();
    }
    if (
      persist({
        version: 2,
        // Other items may have been saved while the server was answering.
        items: latest.current.items.filter((other) => other.id !== entry.id),
      })
    )
      msg.success("Đã xóa khỏi danh sách.");
  }
  const filtered = library.items.filter(
    (entry) =>
      entry.kind === kind &&
      entry.config.title
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <div className="interface-library">
      {context}
      {initial.error && (
        <Alert
          type="warning"
          showIcon
          title="Không đọc được thư viện đã lưu. Bản lưu cũ chưa bị thay đổi; lưu thư viện mới sẽ thay thế bản bị lỗi."
        />
      )}
      {editing ? (
        <InterfaceEditor
          key={editing.id}
          item={editing}
          savedInitially={library.items.some(
            (entry) => entry.id === editing.id,
          )}
          templates={library.items.filter(
            (entry) => entry.kind === "component" && entry.id !== editing.id,
          )}
          onBack={() => {
            setTab(editing.kind);
            setQuery("");
            setEditing(undefined);
          }}
          onSave={(config) => save(editing, config)}
          publishControls={
            editing.kind === "interface"
              ? (dirty) => (
                  <PublishControls
                    item={library.items.find(
                      (entry) => entry.id === editing.id,
                    )}
                    state={pageState}
                    dirty={dirty}
                  />
                )
              : undefined
          }
          onSaveComponent={(config) =>
            save(newItem("component", config), config)
          }
        />
      ) : (
        <>
          <div className="interface-library-heading">
            <div>
              <h3>Thư viện giao diện</h3>
              <p className="interface-help">
                Bản nháp lưu theo tài khoản trên trình duyệt này. Xuất bản giao
                diện để gửi link cho khách xem.
              </p>
            </div>
            <Space wrap>
              {tab === "interface" && (
                <Button onClick={startHome}>Tạo từ mẫu trang chủ</Button>
              )}
              <Button
                type="primary"
                icon={<PlusOutlined aria-hidden />}
                onClick={() => setEditing(newItem(kind))}
              >
                {kind === "interface" ? "Tạo giao diện" : "Tạo component"}
              </Button>
            </Space>
          </div>
          <Tabs
            activeKey={tab}
            onChange={(key) => {
              setTab(key as typeof tab);
              setQuery("");
            }}
            items={[
              {
                key: "interface",
                label: `Giao diện (${library.items.filter((entry) => entry.kind === "interface").length})`,
              },
              {
                key: "component",
                label: `Component của tôi (${library.items.filter((entry) => entry.kind === "component").length})`,
              },
              {
                key: "published",
                label: pageState.pages
                  ? `Trang đã đăng (${pageState.pages.length})`
                  : "Trang đã đăng",
              },
            ]}
          />
          {tab === "published" ? (
            <PublishedPages
              state={pageState}
              drafts={new Set(library.items.map((entry) => entry.id))}
            />
          ) : (
            <>
              <Input
                className="interface-library-search"
                aria-label="Tìm theo tên"
                placeholder="Tìm theo tên…"
                prefix={<SearchOutlined />}
                allowClear
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {!filtered.length ? (
                <Empty
                  description={
                    query
                      ? "Không tìm thấy kết quả"
                      : kind === "interface"
                        ? "Chưa có giao diện. Tạo giao diện đầu tiên để bắt đầu."
                        : "Chưa có component. Tạo component từ một hoặc nhiều widget Ant Design để dùng lại."
                  }
                />
              ) : (
                <div className="interface-library-grid">
                  {filtered.map((entry) => (
                    <article
                      className="interface-library-card"
                      key={entry.id}
                      aria-label={`${entry.kind === "interface" ? "Giao diện" : "Component"} ${entry.config.title}`}
                    >
                      <Tag color={kind === "interface" ? "blue" : "purple"}>
                        {kind === "interface" ? "Giao diện" : "Component"}
                      </Tag>
                      <h3>{entry.config.title}</h3>
                      <p>
                        {kind === "interface"
                          ? `${allFields(entry.config).length} trường · ${entry.config.columns} cột`
                          : `${allFields(entry.config).length} widget`}
                      </p>
                      <div className="interface-card-fields">
                        {allFields(entry.config)
                          .slice(0, 4)
                          .map((field) => (
                            <span key={field.id}>{fieldLabel(field)}</span>
                          ))}
                        {allFields(entry.config).length > 4 && (
                          <span>
                            +{allFields(entry.config).length - 4} trường
                          </span>
                        )}
                      </div>
                      <p className="interface-help">
                        Cập nhật:{" "}
                        {new Date(entry.updatedAt).toLocaleString("vi-VN")}
                      </p>
                      <Space wrap>
                        <Button
                          type="primary"
                          onClick={() => setEditing(entry)}
                        >
                          Thiết kế
                        </Button>
                        <Button
                          onClick={() => setPreview(entry)}
                          disabled={!entry.config.fields.length}
                        >
                          Xem trước
                        </Button>
                        <Button onClick={() => duplicate(entry)}>
                          Nhân bản
                        </Button>
                        <Popconfirm
                          title={`Xóa ${entry.config.title}?`}
                          description={
                            livePage(entry.id)
                              ? "Giao diện này đang đăng. Trang khách sẽ ngừng ngay."
                              : "Các bản sao đã thêm vào giao diện khác được giữ lại."
                          }
                          okText="Xóa"
                          cancelText="Hủy"
                          onConfirm={() => remove(entry)}
                        >
                          <Button danger>Xóa</Button>
                        </Popconfirm>
                      </Space>
                      {entry.kind === "interface" && (
                        <PublishControls item={entry} state={pageState} />
                      )}
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
      <Modal
        title={preview?.config.title}
        open={!!preview}
        onCancel={() => setPreview(undefined)}
        footer={null}
        width={900}
        destroyOnHidden
      >
        {preview && (
          <Renderer
            key={preview.id}
            config={
              preview.kind === "component"
                ? toComponentConfig(preview.config)
                : preview.config
            }
          />
        )}
      </Modal>
    </div>
  );
}
