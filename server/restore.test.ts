import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it } from "vitest";
import {
  emptyConfig,
  makeContent,
} from "../src/features/system/interface/model";
import { createPages } from "./pages";

const script = resolve("restore.mjs");
const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const page = { ...emptyConfig, title: "Trang", fields: [makeContent("Line")] };
let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "orbit-restore-"));
  mkdirSync(join(folder, ".orbit"));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));
function database(name: string) {
  const db = new DatabaseSync(join(folder, ".orbit", name));
  db.exec(`CREATE TABLE workshop (id INTEGER PRIMARY KEY, version INTEGER, data TEXT);
    INSERT INTO workshop VALUES(1,3,'[]');
    CREATE TABLE files (id TEXT PRIMARY KEY, content BLOB NOT NULL);`);
  return db;
}
const restore = (...args: string[]) =>
  execFileSync(process.execPath, [script, "backup-1.db", ...args], {
    cwd: folder,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

it("brings back pages and images from a new backup", () => {
  const backup = database("backup-1.db");
  const pages = createPages(backup);
  const { id } = pages.publish("admin", "item", page);
  const image = pages.addImage("admin", png);
  backup.close();
  const current = database("workshop.db");
  const old = createPages(current).publish("admin", "other", page).id;
  current.close();
  restore("--confirm");
  const db = new DatabaseSync(join(folder, ".orbit", "workshop.db"));
  const result = createPages(db);
  expect(result.publicPage(id)?.title).toBe("Trang");
  expect(result.image(image)?.type).toBe("image/png");
  expect(result.publicPage(old)).toBeUndefined();
  db.close();
});

it("accepts a backup made before pages existed and says what will be lost", () => {
  database("backup-1.db").close();
  const current = database("workshop.db");
  const { id } = createPages(current).publish("admin", "item", page);
  current.close();
  expect(restore()).toContain("chưa có trang đã đăng");
  restore("--confirm");
  const db = new DatabaseSync(join(folder, ".orbit", "workshop.db"));
  expect(createPages(db).publicPage(id)).toBeUndefined();
  db.close();
});
