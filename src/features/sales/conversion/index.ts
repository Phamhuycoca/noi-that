import { type Row } from "../../../model";
import { type ReportContext } from "../../../shared/report";
function build({ list, period }: ReportContext): Row[] {
  return list("customer").map((c) => {
    const quotes = list("quote").filter(
      (r) => period(r) && r.customer === c.id,
    );
    const won = quotes.filter((r) => r.status === "Đã duyệt").length;
    return {
      "Khách hàng": c.name,
      "Báo giá": String(quotes.length),
      "Đã duyệt": String(won),
      "Tỷ lệ duyệt": quotes.length
        ? ((won * 100) / quotes.length).toFixed(1) + "%"
        : "—",
    };
  });
}
export default { title: "Tỷ lệ chốt báo giá", group: 0, dates: true, build };
