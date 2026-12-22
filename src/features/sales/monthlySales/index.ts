import { type Row, sum, total } from "../../../model";
import { type ReportContext, active, money } from "../../../shared/report";
function build({ period, docs }: ReportContext): Row[] {
  return Array.from(new Set(docs.filter(period).map((r) => r.date.slice(0, 7))))
    .sort()
    .reverse()
    .map((month) => {
      const orders = docs.filter((r) => period(r) && r.date.startsWith(month));
      return {
        Tháng: month,
        "Đơn hàng": String(orders.length),
        "Doanh số": money(sum(orders, total)),
        "Đã hoàn tất": money(
          sum(
            orders.filter((r) => !active(r)),
            total,
          ),
        ),
      };
    });
}
export default { title: "Doanh số theo tháng", group: 0, dates: true, build };
