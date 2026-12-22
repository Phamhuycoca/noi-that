import type { ActionContext } from "../../../shared/action";
import { create } from "../../../shared/create";
import { today } from "../../../model";
import { Modal } from "antd";
export function reserveActions({ r, send }: ActionContext) {
  return r.kind === "reserve" && r.status === "Đã giữ"
    ? [
        {
          key: "release",
          label: "Xuất lượng đã giữ",
          onClick: () => {
            Modal.confirm({
              title: "Giải phóng và xuất " + r.qty + " đơn vị?",
              onOk: () =>
                send([
                  { ...r, status: "Đã giải phóng" },
                  { ...create("out", r), date: today() },
                ]),
            });
          },
        },
      ]
    : [];
}
