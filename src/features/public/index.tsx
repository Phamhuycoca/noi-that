import { useEffect, useState } from "react";
import { Button, ConfigProvider, Result, Spin } from "antd";
import { parseConfig, type DesignerConfig } from "../system/interface/model";
import { Renderer } from "../system/interface/Renderer";
import { theme } from "../../theme";
import "./styles.css";

type View = { config: DesignerConfig } | "loading" | "gone" | "failed";

async function load(id: string): Promise<View> {
  if (!/^[a-f0-9]{32}$/.test(id)) return "gone";
  try {
    const response = await fetch(`/api/public/page/${id}`);
    if (response.status === 404) return "gone";
    if (!response.ok) return "failed";
    return { config: parseConfig((await response.json()).config) };
  } catch {
    return "failed";
  }
}

// What customers see. Uses no session and none of the internal app.
export default function PublicPage({ id }: { id: string }) {
  const [view, setView] = useState<View>("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void load(id).then((next) => active && setView(next));
    return () => {
      active = false;
    };
  }, [id, attempt]);
  const title =
    typeof view === "object"
      ? view.config.title
      : view === "gone"
        ? "Không tìm thấy trang"
        : "";
  useEffect(() => {
    document.title = title;
  }, [title]);
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    return () => robots.remove();
  }, []);
  return (
    <ConfigProvider theme={theme}>
      {view === "loading" ? (
        <div className="public-state">
          <Spin aria-label="Đang tải trang" />
        </div>
      ) : view === "gone" ? (
        <Result
          status="info"
          title="Trang này không tồn tại hoặc đã ngừng đăng."
          subTitle="Vui lòng liên hệ người đã gửi link cho bạn."
        />
      ) : view === "failed" ? (
        <Result
          status="warning"
          title="Không tải được trang."
          subTitle="Kiểm tra kết nối mạng rồi thử lại."
          extra={
            <Button
              type="primary"
              onClick={() => {
                setView("loading");
                setAttempt(attempt + 1);
              }}
            >
              Thử lại
            </Button>
          }
        />
      ) : (
        <main
          className="public-page"
          aria-label={view.config.title}
          style={{ maxWidth: view.config.canvasSize?.width ?? 1100 }}
        >
          <Renderer config={view.config} readOnly />
        </main>
      )}
    </ConfigProvider>
  );
}
