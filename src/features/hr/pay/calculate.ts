import { find, sum, total, type Row } from "../../../model";
export function payroll(rows: Row[], r: Row) {
  const related = (kind: string) =>
    find(rows, kind).filter(
      (x) => x.staff === r.staff && x.date.startsWith(r.date.slice(0, 7)),
    );
  const staff = rows.find((x) => x.id === r.staff);
  return {
    ...r,
    rate: staff?.rate || "0",
    days: String(sum(related("time"), (x) => +x.days)),
    hours: String(sum(related("time"), (x) => +x.hours)),
    advance: String(sum(related("advance"), total)),
    qty: "1",
    price: String(sum(related("piece"), total)),
  };
}
