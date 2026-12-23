import { useState } from "react";
import { Alert, Button, Empty, Space } from "antd";
import { PageLink } from "./PageLink";
import { StopPublishing } from "./PublishControls";
import type { usePages } from "./usePages";

export function PublishedPages({
  state: { pages, failed, reload },
  drafts,
}: {
  state: ReturnType<typeof usePages>;
  drafts: Set<string>;
}) {
  const [link, setLink] = useState<string>();
  if (failed)
    return (
      <Alert
        type="error"
        showIcon
        title="Không tải được danh sách trang đã đăng."
        action={<Button onClick={() => void reload()}>Thử lại</Button>}
      />
    );
  if (!pages) return <p>Đang tải…</p>;
  if (!pages.length)
    return <Empty description="Chưa có trang nào được đăng." />;
  return (
    <div className="interface-library-grid">
      {pages.map((page) => (
        <article
          className="interface-library-card"
          key={page.id}
          aria-label={`Trang ${page.title}`}
        >
          <h3>{page.title}</h3>
          <p className="interface-help">
            Đăng lúc: {new Date(page.updatedAt).toLocaleString("vi-VN")}
          </p>
          {!page.mine && (
            <p className="interface-help">Tài khoản: {page.owner}</p>
          )}
          {page.mine && !drafts.has(page.itemId) && (
            <p className="interface-help">
              Bản nháp không có trong trình duyệt này.
            </p>
          )}
          <Space wrap>
            <Button onClick={() => setLink(page.id)}>Lấy link</Button>
            <StopPublishing page={page} reload={reload} />
          </Space>
        </article>
      ))}
      <PageLink id={link} close={() => setLink(undefined)} />
    </div>
  );
}
