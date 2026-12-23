import type { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import {
  allFields,
  configBytes,
  MAX_PAGE_BYTES,
  parseConfig,
  type DesignerConfig,
} from "../src/features/system/interface/model";
import { stripMetadata, type ImageType } from "./metadata";

export type PublishedPage = {
  id: string;
  itemId: string;
  owner: string;
  title: string;
  config: DesignerConfig;
  updatedAt: string;
};
const MAX_PAGES = 100;
const MAX_IMAGES = 500;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const newId = () => randomBytes(16).toString("hex");

// Judged by content; the file name and declared type come from the browser.
function imageType(bytes: Buffer): ImageType | undefined {
  const starts = (hex: string) =>
    bytes.subarray(0, hex.length / 2).toString("hex") === hex;
  if (starts("89504e470d0a1a0a")) return "image/png";
  if (starts("ffd8ff")) return "image/jpeg";
  if (
    bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
    bytes.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return "image/webp";
}

// Kept apart from the workshop record, so publishing never conflicts with data entry.
export function createPages(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS pages (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, item TEXT NOT NULL,
    config TEXT NOT NULL, updated TEXT NOT NULL, UNIQUE(owner, item));
  CREATE TABLE IF NOT EXISTS page_images (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, type TEXT NOT NULL,
    content BLOB NOT NULL);`);
  const count = (table: "pages" | "page_images") =>
    Number(db.prepare(`SELECT count(*) AS total FROM ${table}`).get()!.total);
  const toPage = (row: Record<string, unknown>): PublishedPage => {
    const config = JSON.parse(String(row.config)) as DesignerConfig;
    return {
      id: String(row.id),
      itemId: String(row.item),
      owner: String(row.owner),
      title: config.title,
      config,
      updatedAt: String(row.updated),
    };
  };
  const find = (id: string) => {
    const row = db.prepare("SELECT * FROM pages WHERE id=?").get(id);
    return row && toPage(row);
  };
  return {
    find,
    publish(owner: string, itemId: unknown, value: unknown): PublishedPage {
      if (typeof itemId !== "string" || !/^[\w-]{1,80}$/.test(itemId))
        throw Error("Giao diện không hợp lệ.");
      const config = parseConfig(value);
      const fields = allFields(config);
      if (!fields.length)
        throw Error("Trang đang trống. Hãy thêm nội dung trước khi đăng.");
      if (fields.some((field) => field.kind === "Password"))
        throw Error("Không thể đăng trang có ô Mật khẩu.");
      const data = JSON.stringify(config);
      if (configBytes(config) > MAX_PAGE_BYTES)
        throw Error("Trang vượt quá 200 KB. Hãy bớt nội dung chữ.");
      const old = db
        .prepare("SELECT id FROM pages WHERE owner=? AND item=?")
        .get(owner, itemId);
      if (!old && count("pages") >= MAX_PAGES)
        throw Error("Đã đủ 100 trang. Hãy ngừng đăng bớt trang cũ.");
      const id = old ? String(old.id) : newId();
      db.prepare(
        `INSERT INTO pages(id,owner,item,config,updated) VALUES(?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET config=excluded.config, updated=excluded.updated`,
      ).run(id, owner, itemId, data, new Date().toISOString());
      return find(id)!;
    },
    unpublish(owner: string, id: unknown) {
      if (typeof id !== "string") return false;
      return Boolean(
        db
          .prepare("DELETE FROM pages WHERE id=? AND (owner=? OR ?='admin')")
          .run(id, owner, owner).changes,
      );
    },
    list(owner: string): PublishedPage[] {
      return db
        .prepare(
          "SELECT * FROM pages WHERE owner=? OR ?='admin' ORDER BY updated DESC",
        )
        .all(owner, owner)
        .map(toPage);
    },
    publicPage(id: string) {
      const page = find(id);
      return page && { title: page.title, config: page.config };
    },
    addImage(owner: string, bytes: Buffer) {
      const type = imageType(bytes);
      if (!type || bytes.length > MAX_IMAGE_BYTES)
        throw Error("Chỉ nhận ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.");
      if (count("page_images") >= MAX_IMAGES)
        throw Error("Đã đủ 500 ảnh trên máy chủ. Không thể tải thêm.");
      const id = newId();
      db.prepare("INSERT INTO page_images VALUES(?,?,?,?)").run(
        id,
        owner,
        type,
        stripMetadata(bytes, type),
      );
      return id;
    },
    image(id: string) {
      const row = db
        .prepare("SELECT type,content FROM page_images WHERE id=?")
        .get(id);
      return (
        row && {
          type: String(row.type),
          content: row.content as Uint8Array,
        }
      );
    },
  };
}
