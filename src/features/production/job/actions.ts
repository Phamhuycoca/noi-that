import type { ActionContext } from "../../../shared/action";
import { create } from "../../../shared/create";
import { find } from "../../../model";
import { Modal } from "antd";
export function jobActions({ rows, r, send, info }: ActionContext) {
  return r.kind === "job"
    ? [
        {
          key: "batch",
          label: "Tạo việc theo công đoạn",
          onClick: () => {
            const stages = find(rows, "stage").filter(
              (stage) =>
                !rows.some(
                  (t) =>
                    t.kind === "task" &&
                    t.job === r.id &&
                    t.source === stage.id,
                ),
            );
            if (!stages.length)
              return info(
                "Không có công đoạn mới. Hãy khai báo Quy trình & công đoạn.",
              );
            Modal.confirm({
              title: "Tạo " + stages.length + " công việc?",
              content: stages.map((x) => x.name).join(" → "),
              onOk: () =>
                send(
                  stages.reverse().map((x) => ({
                    ...create("task", r),
                    name: x.name,
                    team: x.team || r.team,
                    source: x.id,
                    progress: "0",
                  })),
                ),
            });
          },
        },
      ]
    : [];
}
