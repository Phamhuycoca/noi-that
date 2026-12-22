import { type Row, sum, stock } from "../../../model";
import { type ReportContext, active, money } from "../../../shared/report";
function build({ list, rows }: ReportContext): Row[] {
  return list("warehouse").flatMap((w) =>
    list("material").map((m) => {
      const available = stock(rows, m.id, w.id);
      const reserved = sum(
        list("reserve").filter(
          (r) => r.material === m.id && r.warehouse === w.id && active(r),
        ),
        (r) => +r.qty,
      );
      return {
        Kho: w.name,
        "Vật tư": m.name,
        ĐVT: m.unit,
        "Tồn thực": String(available + reserved),
        "Đã giữ": String(reserved),
        "Khả dụng": String(available),
        "Giá trị tồn": money((available + reserved) * +m.price),
        "Toàn xưởng": stock(rows, m.id) <= +m.min ? "Cần nhập" : "Đủ",
      };
    }),
  );
}
export default { title: "Tồn kho", group: 4, dates: false, build };
