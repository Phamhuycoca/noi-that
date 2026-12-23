import { useState } from "react";
import { Button, Modal, Popconfirm, Space, Tag, message } from "antd";
import { post } from "./api";
import type { LibraryItem } from "./library";
import { allFields, isContent, parseConfig } from "./model";
import { PageLink } from "./PageLink";
import type { PublishedPage } from "./usePages";

export function StopPublishing({
  page,
  reload,
}: {
  page: PublishedPage;
  reload: () => Promise<unknown>;
}) {
  const [msg, context] = message.useMessage();
  return (
    <>
      {context}
      <Popconfirm
        title={`Ngừng đăng ${page.title}?`}
        description="Link đã gửi cho khách sẽ hết hiệu lực. Đăng lại sẽ tạo link mới."
        okText="Ngừng đăng ngay"
        cancelText="Hủy"
        onConfirm={async () => {
          try {
            await post("pages/unpublish", { id: page.id });
          } catch (error) {
            msg.error((error as Error).message);
          }
          await reload();
        }}
      >
        <Button danger>Ngừng đăng</Button>
      </Popconfirm>
    </>
  );
}
// Always publishes the saved version, never what is still being edited.
export function PublishControls({
  item,
  page,
  dirty = false,
  reload,
}: {
  item?: LibraryItem;
  page?: PublishedPage;
  dirty?: boolean;
  reload: () => Promise<PublishedPage[] | undefined>;
}) {
  const [link, setLink] = useState<string>();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, context] = message.useMessage();
  const unsaved = dirty || !item;
  const changed =
    !!item &&
    !!page &&
    JSON.stringify(parseConfig(item.config)) !==
      JSON.stringify(parseConfig(page.config));
  async function publish() {
    if (!item) return;
    setAsking(false);
    setBusy(true);
    try {
      if (page) {
        // Publishing again would silently hand out a different link.
        const pages = await reload();
        if (!pages?.some((live) => live.id === page.id)) {
          msg.warning(
            pages
              ? "Trang này đã bị ngừng đăng ở nơi khác. Bấm Xuất bản nếu muốn tạo link mới."
              : "Chưa cập nhật được vì không kiểm tra được trang đang đăng. Vui lòng thử lại.",
          );
          return;
        }
      }
      const { id } = await post<{ id: string }>("pages/publish", {
        itemId: item.id,
        config: item.config,
      });
      if (page) msg.success("Đã cập nhật bản đăng.");
      else setLink(id);
      await reload();
    } catch (error) {
      msg.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const start = () => {
    if (item && allFields(item.config).some((field) => !isContent(field)))
      setAsking(true);
    else void publish();
  };
  return (
    <Space wrap className="interface-publish">
      {context}
      {page && (
        <Tag color={changed || dirty ? "orange" : "green"}>
          {changed || dirty ? "Có thay đổi chưa đăng" : "Đang đăng"}
        </Tag>
      )}
      {(!page || changed || dirty) && (
        <Button
          loading={busy}
          disabled={unsaved || !allFields(item.config).length}
          onClick={start}
        >
          {page ? "Cập nhật bản đăng" : "Xuất bản"}
        </Button>
      )}
      {unsaved && (
        <span className="interface-help">Lưu cấu hình trước khi đăng.</span>
      )}
      {page && (
        <>
          <Button onClick={() => setLink(page.id)}>Lấy link</Button>
          <StopPublishing page={page} reload={reload} />
        </>
      )}
      <PageLink id={link} close={() => setLink(undefined)} />
      <Modal
        title="Trang có ô nhập liệu"
        open={asking}
        okText="Vẫn đăng"
        cancelText="Hủy"
        onOk={() => void publish()}
        onCancel={() => setAsking(false)}
      >
        Khách điền vào các ô nhập liệu cũng không gửi đi đâu, vì trang này chỉ
        để xem.
      </Modal>
    </Space>
  );
}
