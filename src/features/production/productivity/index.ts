import { type Row, sum } from "../../../model";
import { type ReportContext, active } from "../../../shared/report";
function build({ list }: ReportContext): Row[] {
  return list("job").map((j) => {
    const tasks = list("task").filter((t) => t.job === j.id);
    return {
      Lệnh: j.name,
      Tổ: j.team,
      "Tiến độ": j.progress + "%",
      "Công việc": String(tasks.length),
      Xong: String(tasks.filter((t) => !active(t)).length),
      "Lỗi QC": String(
        sum(
          list("qc").filter((q) => q.job === j.id),
          (q) => +q.defects,
        ),
      ),
    };
  });
}
export default { title: "Năng suất & lỗi", group: 3, dates: false, build };
