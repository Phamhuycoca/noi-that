import { type Row, sum, total } from "../../../model";
import { type ReportContext, money } from "../../../shared/report";
function build({ period, cash, cost }: ReportContext): Row[] {
  return Array.from(new Set([...cash, ...cost].map((r) => r.account))).map(
    (a) => {
      const amount = (rs: Row[]) =>
        sum(
          rs.filter((r) => period(r) && r.account === a),
          total,
        );
      return {
        Quỹ: a,
        Thu: money(amount(cash)),
        Chi: money(amount(cost)),
        "Chênh lệch": money(amount(cash) - amount(cost)),
      };
    },
  );
}
export default { title: "Sổ quỹ", group: 7, dates: true, build };
