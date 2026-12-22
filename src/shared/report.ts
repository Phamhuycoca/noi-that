import { find, type Row } from "../model";
export const money = (v: number) => v.toLocaleString("vi-VN") + " ₫";
export const active = (r: Row) =>
  ![
    "Đã hủy",
    "Từ chối",
    "Hoàn tất",
    "Đã giao",
    "Đã ký",
    "Đã duyệt",
    "Thanh lý",
    "Đã trả",
    "Đã giải phóng",
    "Đã nhận",
    "Đạt",
  ].includes(r.status);
export const reminders = (rows: Row[]) =>
  rows
    .filter(
      (r) =>
        active(r) &&
        r.due &&
        r.due <= new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
export function context(rows: Row[], from: string, to: string) {
  const list = (k: string) =>
    find(rows, k).filter((r) => r.status !== "Đã hủy");
  const period = (r: Row) => (!from || r.date >= from) && (!to || r.date <= to);
  const name = (id: string) => rows.find((r) => r.id === id)?.name || "—";
  const docs = list("order"),
    cash = list("income"),
    cost = list("expense");
  return { list, period, name, docs, cash, cost, rows, from };
}
export type ReportContext = ReturnType<typeof context>;
