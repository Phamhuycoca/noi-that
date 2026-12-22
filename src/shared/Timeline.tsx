import type { Row } from "../model";
export function Timeline({
  rows,
  edit,
}: {
  rows: Row[];
  edit: (r: Row) => void;
}) {
  const dated = rows
    .filter((x) => x.start && x.due)
    .sort((a, b) => a.start.localeCompare(b.start));
  if (!dated.length)
    return <p>Nhập ngày bắt đầu và hạn hoàn thành để hiển thị Gantt.</p>;
  const day = 86400000;
  const start = Date.parse(dated[0].start);
  const end = Math.max(...dated.map((x) => Date.parse(x.due))) + day;
  const pct = (duration: number) => (duration * 100) / (end - start) + "%";
  return (
    <div className="timeline">
      <div className="row">
        {dated[0].start}
        <span>{new Date(end - day).toISOString().slice(0, 10)}</span>
      </div>
      {dated.map((r) => (
        <button key={r.id} onClick={() => edit(r)}>
          {r.name} · {r.start} → {r.due} · {+r.progress || 0}%
          <div
            style={{
              marginLeft: pct(Date.parse(r.start) - start),
              width: pct(Date.parse(r.due) + day - Date.parse(r.start)),
            }}
          >
            <div style={{ width: (+r.progress || 0) + "%" }} />
          </div>
        </button>
      ))}
      {dated.length < rows.length && (
        <p>{rows.length - dated.length} mục chưa đủ ngày bắt đầu và hạn.</p>
      )}
    </div>
  );
}
