import { type Row, sum, stock } from "../../../model";
import { type ReportContext, active } from "../../../shared/report";
function build({ list, rows }: ReportContext): Row[] {
  return list("material").map((m) => {
    const needed = sum(
      list("job").filter(active),
      (j) =>
        +j.qty *
        sum(
          list("bom").filter(
            (b) => b.material === m.id && b.product === j.product,
          ),
          (b) => +b.qty * (1 + +b.loss / 100),
        ),
    );
    const have = stock(rows, m.id);
    return {
      "Vật tư": m.name,
      "Đơn vị": m.unit,
      "Định mức lệnh mở": String(+needed.toFixed(4)),
      "Khả dụng": String(have),
      "Thiếu dự kiến": String(+Math.max(0, needed - have).toFixed(4)),
    };
  });
}
export default { title: "Nhu cầu vật tư", group: 2, dates: false, build };
