import { type Row, sum, total } from "../../../model";
import { type ReportContext, money } from "../../../shared/report";
function build({ list, docs, cash, cost }: ReportContext): Row[] {
  return list("project").map((p) => {
    const sales = sum(
      docs.filter((r) => r.project === p.id),
      total,
    );
    const spending = sum(
      cost.filter((r) => r.project === p.id),
      total,
    );
    const received = sum(
      cash.filter(
        (r) =>
          r.project === p.id ||
          docs.some((d) => d.id === r.order && d.project === p.id),
      ),
      total,
    );
    return {
      "Công trình": p.name,
      "Giá trị đơn": money(sales),
      "Đã thu": money(received),
      "Đã chi": money(spending),
      "Dòng tiền ròng": money(received - spending),
      "Lãi dự kiến theo phiếu chi": money(sales - spending),
    };
  });
}
export default { title: "Kết quả công trình", group: 7, dates: false, build };
