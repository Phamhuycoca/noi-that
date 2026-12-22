import { schema, type Row } from "../../../model";
import { create } from "../../../shared/create";
import { Modal, message } from "antd";
export async function importCuts(
  file: File,
  send: (rows: Row[]) => Promise<void>,
) {
  try {
    const { Workbook } = await import("exceljs");
    const book = new Workbook();
    await book.xlsx.load(await file.arrayBuffer());
    const sheet = book.worksheets[0],
      batch: Row[] = [];
    sheet.eachRow((line, i) => {
      if (i === 1) return;
      const r = create("cut");
      schema.cut.fields.forEach((f, j) => (r[f] = line.getCell(j + 2).text));
      batch.push(r);
    });
    if (!batch.length) throw Error();
    Modal.confirm({
      title: "Nhập " + batch.length + " chi tiết mới?",
      onOk: () => send(batch),
    });
  } catch {
    message.error(
      "Dùng mẫu Excel xuất từ danh sách cắt, giữ nguyên thứ tự cột.",
    );
  }
}
