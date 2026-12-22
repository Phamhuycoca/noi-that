import { type Row } from "../../../model";
import { type ReportContext, money } from "../../../shared/report";
function build({ list, period, name }: ReportContext): Row[] {
  return list("purchase")
    .filter(period)
    .sort((a, b) => a.material.localeCompare(b.material) || +a.price - +b.price)
    .map((r) => ({
      "Vật tư": name(r.material),
      "Nhà cung cấp": name(r.supplier),
      "Ngày mua": r.date,
      "Đơn giá": money(+r.price),
      "Số lượng": r.qty,
    }));
}
export default { title: "So sánh giá mua", group: 5, dates: true, build };
