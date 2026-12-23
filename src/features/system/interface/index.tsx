import { useState } from "react";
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
import { allFields, parseConfig, type DesignerConfig } from "./model";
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
  const [kind, setKind] = useState<LibraryItem["kind"]>("interface");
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
            setKind(editing.kind);
            setQuery("");
            setEditing(undefined);
          }}
          onSave={(config) => save(editing, config)}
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
                Quản lý giao diện và component ghép từ widget Ant Design. Dữ
                liệu lưu theo tài khoản trên trình duyệt này.
              </p>
            </div>
            <Button
              type="primary"
              icon={<PlusOutlined aria-hidden />}
              onClick={() => setEditing(newItem(kind))}
            >
              {kind === "interface" ? "Tạo giao diện" : "Tạo component"}
            </Button>
          </div>
          <Tabs
            activeKey={kind}
            onChange={(key) => {
              setKind(key as LibraryItem["kind"]);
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
            ]}
          />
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
                        <span key={field.id}>
                          {field.title || "Chưa đặt nhãn"}
                        </span>
                      ))}
                    {allFields(entry.config).length > 4 && (
                      <span>+{allFields(entry.config).length - 4} trường</span>
                    )}
                  </div>
                  <p className="interface-help">
                    Cập nhật:{" "}
                    {new Date(entry.updatedAt).toLocaleString("vi-VN")}
                  </p>
                  <Space wrap>
                    <Button type="primary" onClick={() => setEditing(entry)}>
                      Thiết kế
                    </Button>
                    <Button
                      onClick={() => setPreview(entry)}
                      disabled={!entry.config.fields.length}
                    >
                      Xem trước
                    </Button>
                    <Button onClick={() => duplicate(entry)}>Nhân bản</Button>
                    <Popconfirm
                      title={`Xóa ${entry.config.title}?`}
                      description="Các bản sao đã thêm vào giao diện khác được giữ lại."
                      okText="Xóa"
                      cancelText="Hủy"
                      onConfirm={() => {
                        if (
                          persist({
                            version: 2,
                            items: library.items.filter(
                              (other) => other.id !== entry.id,
                            ),
                          })
                        )
                          msg.success("Đã xóa khỏi danh sách.");
                      }}
                    >
                      <Button danger>Xóa</Button>
                    </Popconfirm>
                  </Space>
                </article>
              ))}
            </div>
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
