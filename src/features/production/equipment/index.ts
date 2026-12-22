import { type Row, sum, total } from "../../../model";
import { type ReportContext, money } from "../../../shared/report";
function build({ list, period }: ReportContext): Row[] {
  return list("machine").map((m) => ({
    Máy: m.name,
    "Tình trạng": m.status,
    "Bảo trì tiếp": m.due,
    "Chi phí bảo trì": money(
      sum(
        list("repair").filter((r) => period(r) && r.machine === m.id),
        total,
      ),
    ),
  }));
}
export default { title: "Chi phí máy móc", group: 3, dates: true, build };
