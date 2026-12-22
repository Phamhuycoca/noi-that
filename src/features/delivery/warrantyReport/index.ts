import { type Row, sum, total } from "../../../model";
import { type ReportContext, active, money } from "../../../shared/report";
function build({ list, period, docs }: ReportContext): Row[] {
  return docs.map((d) => {
    const issues = list("warranty").filter(
      (r) => period(r) && r.order === d.id,
    );
    return {
      "Đơn hàng": d.name,
      "Yêu cầu": String(issues.length),
      "Chưa xong": String(issues.filter(active).length),
      "Chi phí": money(sum(issues, total)),
    };
  });
}
export default { title: "Chi phí bảo hành", group: 6, dates: true, build };
