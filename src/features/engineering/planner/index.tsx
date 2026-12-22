import { useEffect, useState } from "react";
import { Alert, Button, Space, message, App as AntApp, Spin } from "antd";
import { Link } from "react-router-dom";
import { type Row, type State } from "../../../model";
import { pathFor } from "../../../router/paths";
import { create } from "../../../shared/create";
import { useModelRegions } from "./view3d/regions";
import DesignStudio from "./DesignStudio";
import {
  exportProject,
  newProject,
  openProject,
  parseProject,
} from "./scene/project";
import {
  browserKV,
  DRAFT_KEY,
  loadDraft,
  restoreDraft,
  startAutosave,
} from "./scene/autosave";
import { useCustomModules } from "./catalog/customModuleStore";
import { useTemplates } from "./scene/templateStore";
import { useLayout } from "./ui/layoutStore";
import { useUi } from "./ui/store";
import { setScope } from "./ui/scope";
import "./planner.css";
import "./studio.css";

export default function Planner({
  state,
  id,
  edit,
}: {
  state: State;
  id: string | null;
  edit: (row: Row) => void;
}) {
  const [error, setError] = useState("");
  const [noWebgl, setNoWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const [full, expand] = useState(false);
  const drawing = state.rows.find((r) => r.id === id && r.kind === "design");
  const drawingId = drawing?.id;
  useEffect(() => {
    const controller = new AbortController();
    let stop: (() => void) | undefined;
    async function initialize() {
      if (id && !drawingId) return;
      setScope(state.user, id);
      await Promise.all([
        useTemplates.persist.rehydrate(),
        useCustomModules.persist.rehydrate(),
        useLayout.persist.rehydrate(),
      ]);
      if (controller.signal.aborted) return;
      useUi.setState(useUi.getInitialState());
      useModelRegions.setState({ byModel: {} });
      if (drawingId) {
        const response = await fetch(
          "/api/file/" + encodeURIComponent(drawingId),
          { signal: controller.signal },
        );
        if (!response.ok)
          throw Error("Không thể tải bản vẽ. Kiểm tra phiên đăng nhập.");
        const parsed = parseProject(await response.json());
        if (controller.signal.aborted) return;
        if (!parsed.ok) throw Error(parsed.error);
        openProject(parsed);
        if (
          loadDraft(browserKV) &&
          !window.confirm(
            "Có bản nháp trên máy. Chọn OK để tiếp tục bản nháp, hoặc Hủy để bỏ nháp và mở bản trên máy chủ.",
          )
        )
          browserKV.removeItem(DRAFT_KEY);
      } else newProject();
      if (restoreDraft())
        useUi.getState().showToast("Đã khôi phục bản nháp trên máy này");
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) {
        setNoWebgl(true);
        useUi.getState().setViewMode("2d");
        useUi
          .getState()
          .showToast("WebGL 2 không khả dụng. Đang sử dụng chế độ 2D.");
      } else gl.getExtension("WEBGL_lose_context")?.loseContext();
      stop = startAutosave();
      setReady(true);
    }
    initialize().catch((err) => {
      if (!controller.signal.aborted)
        setError(err instanceof Error ? err.message : "Không mở được bản vẽ");
    });
    return () => {
      controller.abort();
      stop?.();
    };
  }, [state.user, id, drawingId]);
  function save() {
    const { text, filename } = exportProject();
    const blob = new Blob([text], { type: "application/json" });
    if (blob.size > 10485760) {
      message.error("Bản vẽ vượt 10 MB. Hãy lưu ra tệp từ menu Dự án.");
      return;
    }
    const project = JSON.parse(text);
    const reader = new FileReader();
    reader.onload = () =>
      edit({
        ...create("design"),
        project: drawing?.project || "",
        room: drawing?.room || "",
        owner: state.user,
        name: project.name || drawing?.name || "Bố trí nội thất",
        version: String((Number(drawing?.version) || 0) + 1),
        source: drawing?.id || "",
        note: project.scene.items.length + " đối tượng · Interior Planner",
        filename,
        upload: String(reader.result).split(",")[1],
      });
    reader.readAsDataURL(blob);
  }

  if (id && !drawing)
    return (
      <Alert
        type="error"
        title="Không tìm thấy bản vẽ"
        action={<Link to={pathFor("design")}>Danh sách bản vẽ</Link>}
      />
    );
  return (
    <div className={"planner-workspace" + (full ? " expanded" : "")}>
      <div className="row">
        <Link to={pathFor("design")}>← Thiết kế & bản vẽ</Link>
        <span>{drawing?.name || "Bản nháp trên máy"}</span>
        <Space wrap>
          <Button onClick={() => expand(!full)}>
            {full ? "Thu nhỏ" : "Toàn màn hình"}
          </Button>
          <Button type="primary" disabled={!ready} onClick={save}>
            {drawing ? "Lưu phiên bản mới" : "Lưu vào công trình"}
          </Button>
        </Space>
      </div>
      {error ? (
        <Alert type="error" title={error} />
      ) : ready ? (
        <AntApp className="planner-studio">
          <DesignStudio noWebgl={noWebgl} />
        </AntApp>
      ) : (
        <Spin />
      )}
    </div>
  );
}
