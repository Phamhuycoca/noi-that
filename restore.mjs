import { DatabaseSync, backup } from "node:sqlite";
import { validate } from "./src/model.ts";
const name = process.argv[2];
if (!/^backup-\d+\.db$/.test(name || ""))
  throw Error("Chỉ nhập tên tệp backup-….db trong .orbit");
const source = new DatabaseSync(".orbit/" + name, { readOnly: true });
if (source.prepare("pragma integrity_check").get().integrity_check !== "ok")
  throw Error("Tệp SQLite bị lỗi");
const current = source
  .prepare("SELECT data,version FROM workshop WHERE id=1")
  .get();
validate(JSON.parse(current.data));
source.prepare("SELECT id,content FROM files LIMIT 0").all();
if (process.argv[3] !== "--confirm") {
  console.log(
    "Đã kiểm tra bản sao phiên bản " +
      current.version +
      ". Dừng máy chủ rồi thêm --confirm để phục hồi.",
  );
} else {
  const db = new DatabaseSync(".orbit/workshop.db");
  const previous = ".orbit/backup-" + Date.now() + ".db";
  await backup(db, previous);
  db.exec("ATTACH DATABASE '.orbit/" + name + "' AS original");
  db.exec(`BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS workshop(id INTEGER PRIMARY KEY,version INTEGER,data TEXT);
CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,content BLOB NOT NULL);
INSERT OR REPLACE INTO workshop SELECT id,version,data FROM original.workshop;
DELETE FROM files;
INSERT INTO files SELECT id,content FROM original.files;
COMMIT;`);
  db.close();
  console.log(
    "Đã khôi phục. Bản dữ liệu trước khi khôi phục được lưu ở " + previous,
  );
}
source.close();
