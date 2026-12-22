import { type Row, sum, total, today } from "../../../model";
import { type ReportContext, money } from "../../../shared/report";
function build({ list, name, docs, cash, cost }: ReportContext): Row[] {
  return [...docs, ...list("purchase")].map((r) => {
    const sale = r.kind === "order";
    const paid = sum(
      (sale ? cash : cost).filter(
        (x) => x[sale ? "order" : "purchase"] === r.id,
      ),
      total,
    );
    const value =
      total(r) -
      (sale
        ? 0
        : sum(
            list("return").filter((x) => x.purchase === r.id),
            total,
          ));
    return {
      Loại: sale ? "Phải thu" : "Phải trả",
      "Đối tác": name(r.customer || r.supplier),
      Mã: r.id,
      "Giá trị": money(value),
      "Đã thanh toán": money(paid),
      "Còn lại": money(value - paid),
      Hạn: r.due,
      "Cảnh báo": r.due && r.due < today() && value > paid ? "Quá hạn" : "",
    };
  });
}
export default { title: "Công nợ", group: 7, dates: false, build };
