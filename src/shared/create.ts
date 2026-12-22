import { schema, choices, total, today, type Row } from "../model";
export function create(kind: string, prev?: Row) {
  const s = schema[kind];
  const r: Row = { kind };
  for (const f of s.fields)
    r[f] =
      prev?.[f] ||
      choices[f]?.[0] ||
      ({ date: today(), qty: "1", items: "[]", version: "1" } as Row)[f] ||
      "";
  if (s.statuses.length) r.status = s.statuses[0];
  if (prev) {
    r.source = prev.id;
    if (s.fields.includes(prev.kind)) r[prev.kind] = prev.id;
    if (kind === "income" || kind === "expense") r.amount = String(total(prev));
    if (kind !== prev.kind && s.fields.includes("date")) r.date = today();
    if (kind !== prev.kind && s.fields.includes("progress")) r.progress = "0";
    if (prev.kind === "material") r.price = prev.price;
    if (prev.kind === "quote" && kind === "quote")
      r.version = String((+prev.version || 1) + 1);
  }
  return r;
}
