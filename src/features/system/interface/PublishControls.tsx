import { useState } from "react";
import { Button, Modal, Popconfirm, Space, Tag, message } from "antd";
import { post } from "./api";
import type { LibraryItem } from "./library";
import {
  allFields,
  configBytes,
  isContent,
  MAX_PAGE_BYTES,
  parseConfig,
  unfinished,
} from "./model";
import { PageLink } from "./PageLink";
import type { PublishedPage, usePages } from "./usePages";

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
  state: { pages: known, failed, reload },
  dirty = false,
}: {
  item?: LibraryItem;
  state: ReturnType<typeof usePages>;
  dirty?: boolean;
}) {
  const page = known?.find((live) => live.mine && live.itemId === item?.id);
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
  const hasInputs =
    !!item && allFields(item.config).some((field) => !isContent(field));
  const gaps = item ? unfinished(item.config) : [];
  const start = () => {
    const size = item ? configBytes(parseConfig(item.config)) : 0;
    if (size > MAX_PAGE_BYTES)
      msg.error(
        `Trang nặng ${Math.ceil(size / 1000)} KB, tối đa 200 KB. Hãy bớt nội dung chữ hoặc tách thành nhiều trang.`,
      );
    else if (hasInputs || gaps.length) setAsking(true);
    else void publish();
  };
  // Without the list a live page would look unpublished.
  if (!known)
    return failed ? (
      <Space wrap className="interface-publish">
        <span className="interface-help">
          Chưa kiểm tra được trang đang đăng.
        </span>
        <Button onClick={() => void reload()}>Thử lại</Button>
      </Space>
    ) : null;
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
        title="Kiểm tra trước khi đăng"
        open={asking}
        okText="Vẫn đăng"
        cancelText="Hủy"
        onOk={() => void publish()}
        onCancel={() => setAsking(false)}
      >
        {hasInputs && (
          <p>
            Khách điền vào các ô nhập liệu cũng không gửi đi đâu, vì trang này
            chỉ để xem.
          </p>
        )}
        {gaps.length > 0 && (
          <>
            <p>Các widget chưa xong:</p>
            <ul>
              {gaps.map((gap, index) => (
                <li key={index}>{gap}</li>
              ))}
            </ul>
          </>
        )}
      </Modal>
    </Space>
  );
}
