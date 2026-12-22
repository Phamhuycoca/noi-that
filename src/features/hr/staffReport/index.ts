import { type Row, sum, total } from "../../../model";
import { type ReportContext, money } from "../../../shared/report";
function build({ list, period }: ReportContext): Row[] {
  return list("staff").map((r) => {
    const records = (k: string) =>
      list(k).filter((x) => period(x) && x.staff === r.id);
    return {
      "Nhân viên": r.name,
      Công: String(sum(records("time"), (x) => +x.days)),
      "Giờ tăng ca": String(sum(records("time"), (x) => +x.hours)),
      "Lương khoán": money(sum(records("piece"), total)),
      "Tạm ứng": money(sum(records("advance"), total)),
      "Lương theo bảng": money(sum(records("pay"), total)),
    };
  });
}
export default { title: "Tổng hợp chấm công", group: 8, dates: true, build };
