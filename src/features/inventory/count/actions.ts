import type { ActionContext } from "../../../shared/action";
import { create } from "../../../shared/create";
import { stock, today } from "../../../model";
export function countActions({ rows, r, edit, info }: ActionContext) {
  return r.kind === "count"
    ? [
        {
          key: "adjust",
          label: "Cân bằng tồn thực",
          onClick: () => {
            const movements = rows.filter((x) => x.kind !== "reserve");
            const delta = +r.qty - stock(movements, r.material, r.warehouse);
            if (!delta) return info("Tồn thực đã khớp");
            edit({
              ...create(delta > 0 ? "in" : "out", r),
              date: today(),
              qty: String(Math.abs(delta)),
              name: "Điều chỉnh theo " + r.id,
            });
          },
        },
      ]
    : [];
}
