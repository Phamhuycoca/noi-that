import { useRef } from "react";
import {
  Alert,
  Button,
  Input,
  Modal,
  Space,
  message,
  type InputRef,
} from "antd";
import { opensOnlyHere, pageLink } from "./usePages";

export function PageLink({ id, close }: { id?: string; close: () => void }) {
  const input = useRef<InputRef>(null);
  const [msg, context] = message.useMessage();
  const link = id ? pageLink(id) : "";
  async function copy() {
    try {
      // The clipboard API is missing on plain http addresses.
      if (navigator.clipboard) await navigator.clipboard.writeText(link);
      else {
        input.current?.select();
        if (!document.execCommand("copy")) throw Error();
      }
      msg.success("Đã sao chép link.");
    } catch {
      input.current?.select();
      msg.info("Nhấn Ctrl+C để sao chép link.");
    }
  }
  return (
    <Modal title="Trang cho khách" open={!!id} onCancel={close} footer={null}>
      {context}
      <label htmlFor="interface-page-link">Link cho khách</label>
      <Input ref={input} id="interface-page-link" readOnly value={link} />
      <Space wrap style={{ margin: "12px 0" }}>
        <Button type="primary" onClick={() => void copy()}>
          Sao chép
        </Button>
        <Button href={link} target="_blank" rel="noopener noreferrer">
          Mở thử
        </Button>
      </Space>
      {opensOnlyHere() ? (
        <Alert
          type="warning"
          showIcon
          title="Link này chỉ mở được trên máy này"
          description="Để gửi cho khách, hãy mở Orbit bằng địa chỉ mạng của máy (ví dụ http://192.168.1.5:4173) rồi sao chép lại link."
        />
      ) : (
        <p className="interface-help">
          Ai có link đều xem được, không cần đăng nhập. Khách phải truy cập được
          địa chỉ này.
        </p>
      )}
    </Modal>
  );
}
