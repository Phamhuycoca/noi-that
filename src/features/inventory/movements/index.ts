import { type Row, sum, stock } from "../../../model";
import { type ReportContext } from "../../../shared/report";
function build({ list, period, from, rows }: ReportContext): Row[] {
  return list("warehouse").flatMap((w) =>
    list("material").map((m) => {
      const moves = rows.filter(
        (r) =>
          r.material === m.id &&
          ["in", "out", "transfer", "return"].includes(r.kind),
      );
      const opening = from
        ? stock(
            moves.filter((r) => r.date < from),
            m.id,
            w.id,
          )
        : 0;
      const received = sum(
        moves
          .filter(period)
          .filter(
            (r) =>
              (r.kind === "in" && r.warehouse === w.id) ||
              (r.kind === "transfer" && r.target === w.id),
          ),
        (r) => +r.qty,
      );
      const issued = sum(
        moves
          .filter(period)
          .filter((r) => r.kind !== "in" && r.warehouse === w.id),
        (r) => +r.qty,
      );
      return {
        Kho: w.name,
        "Vật tư": m.name,
        ĐVT: m.unit,
        "Đầu kỳ": String(opening),
        Nhập: String(received),
        Xuất: String(issued),
        "Cuối kỳ": String(+(opening + received - issued).toFixed(6)),
      };
    }),
  );
}
export default { title: "Nhập xuất tồn", group: 4, dates: true, build };
