import { designableAlias } from "./designable.alias.ts";
import { defineConfig, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import { DatabaseSync, backup } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { createPages } from "./server/pages";
import { schema, roles, validate, today, type Row } from "./src/model";

function setup({ middlewares }: Pick<ViteDevServer, "middlewares">) {
  const token = () => randomBytes(32).toString("hex");
  const password = process.env.ADMIN_PASSWORD || token().slice(0, 20);
  if (!process.env.ADMIN_PASSWORD) console.log("Orbit | admin | " + password);
  mkdirSync(".orbit", { recursive: true });
  const db = new DatabaseSync(
    process.env.ORBIT_TEST === "1" ? ":memory:" : ".orbit/workshop.db",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS workshop (id INTEGER PRIMARY KEY, version INTEGER, data TEXT); INSERT OR IGNORE INTO workshop VALUES(1,0,'[]')",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, content BLOB NOT NULL)",
  );
  const pages = createPages(db);
  // Adds a log entry without a new version, so nobody typing gets a conflict.
  const saveLog = db.prepare(
    "UPDATE workshop SET data=? WHERE id=1 AND version=?",
  );
  const read = db.prepare("SELECT version,data FROM workshop WHERE id=1");
  const save = db.prepare(
    "UPDATE workshop SET version=version+1,data=? WHERE id=1 AND version=?",
  );
  const sessions = new Map<
    string,
    { until: number; user: string; hash: string }
  >();
  const attempts = new Map<string, number[]>();
  middlewares.use("/api", async (req, res) => {
    const reply = (code: number, data: unknown = {}) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    // Open to customers: no session is read and nothing else is returned.
    const open = req.url?.match(/^\/public\/(page|image)\/([a-f0-9]{32})$/);
    if (open) {
      if (req.method !== "GET") return reply(405);
      try {
        if (open[1] === "page") {
          const page = pages.publicPage(open[2]);
          return page ? reply(200, page) : reply(404);
        }
        const image = pages.image(open[2]);
        if (!image) return reply(404);
        res.writeHead(200, {
          "Content-Type": image.type,
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'",
          "Cache-Control": "public, max-age=31536000, immutable",
        });
        return res.end(image.content);
      } catch {
        return reply(500);
      }
    }
    const now = Date.now();
    for (const [key, s] of sessions) if (s.until <= now) sessions.delete(key);
    const sid =
      req.headers.cookie?.match(/(?:^|; *)orbitSid=([a-f0-9]+)/)?.[1] || "";
    const cookie = (value: string, age: string) =>
      res.setHeader(
        "Set-Cookie",
        "orbitSid=" +
          value +
          "; HttpOnly; Path=/; SameSite=Strict" +
          age +
          (req.headers.origin?.startsWith("https:") ? "; Secure" : ""),
      );
    let body = "";
    if (req.method === "POST") {
      if (
        req.headers["content-type"] !== "application/json" ||
        !["http://" + req.headers.host, "https://" + req.headers.host].includes(
          req.headers.origin || "",
        )
      )
        return reply(403);
      req.setEncoding("utf8");
      try {
        for await (const part of req) {
          body += part;
          const limit =
            { "/save": 16000000, "/images": 7000000, "/pages/publish": 400000 }[
              req.url || ""
            ] ?? 4096;
          if (body.length > limit) return reply(413);
        }
      } catch {
        return reply(400);
      }
    } else if (
      req.method !== "GET" ||
      !(req.url === "/state" || req.url?.startsWith("/file/"))
    )
      return reply(405);
    try {
      const input = JSON.parse(body || "{}");
      const record = read.get()!;
      const rows: Row[] = JSON.parse(String(record.data));
      let version = Number(record.version);
      const account = (user: string) =>
        rows.find(
          (r) =>
            r.kind === "account" && r.name === user && r.status === "Hoạt động",
        );
      if (req.url === "/logout") {
        sessions.delete(sid);
        cookie("", "; Max-Age=0");
        return reply(200);
      }
      let session = sessions.get(sid);
      if (req.url === "/login") {
        const ip = req.socket.remoteAddress || "";
        const recent = (attempts.get(ip) || []).filter((t) => now - t < 60000);
        if (recent.length >= 8) return reply(429);
        attempts.set(ip, [...recent, now]);
        const user = input.username;
        const a = account(user);
        if (
          typeof input.password !== "string" ||
          input.password.length > 256 ||
          !(user === "admin"
            ? input.password === password
            : a &&
              timingSafeEqual(
                scryptSync(input.password, a.salt, 32),
                Buffer.from(a.hash, "hex"),
              ))
        )
          return reply(401);
        attempts.delete(ip);
        sessions.delete(sid);
        const key = token(),
          seconds = input.remember ? 604800 : 28800;
        session = { user, hash: a?.hash || "", until: now + seconds * 1000 };
        sessions.set(key, session);
        cookie(key, input.remember ? "; Max-Age=" + seconds : "");
      }
      if (!session) return reply(401);
      const { user, hash } = session;
      const a = account(user);
      if (user !== "admin" && (!a || a.hash !== hash)) return reply(401);
      const role = user === "admin" ? "Quản trị" : a!.role;
      if (req.url === "/password") {
        if (!a) return reply(403);
        if (
          typeof input.current !== "string" ||
          typeof input.next !== "string" ||
          input.next.length < 10 ||
          input.next.length > 256 ||
          !timingSafeEqual(
            scryptSync(input.current, a.salt, 32),
            Buffer.from(a.hash, "hex"),
          )
        )
          return reply(400);
        a.salt = token();
        a.hash = scryptSync(input.next, a.salt, 32).toString("hex");
        rows.unshift({
          kind: "log",
          id: "LOG-" + token().slice(0, 16),
          date: today(),
          owner: user,
          source: a.id,
          name: "Đổi mật khẩu",
        });
        if (!save.run(JSON.stringify(rows), version).changes) return reply(409);
        cookie("", "; Max-Age=0");
        sessions.delete(sid);
        return reply(200);
      }
      const allowed = (kind: string) =>
        Object.hasOwn(schema, kind) && roles[role].includes(schema[kind].group);
      if (req.url === "/images" || req.url?.startsWith("/pages/")) {
        if (!roles[role].includes(9)) return reply(403);
        // The account id survives a new login name.
        const owner = a?.id ?? "admin";
        const log = (action: string, id: string, title: string) => {
          rows.unshift({
            kind: "log",
            id: "LOG-" + token().slice(0, 16),
            date: today(),
            owner: user,
            source: id,
            name: action,
            note: new Date().toISOString() + " · " + title,
          });
          saveLog.run(JSON.stringify(rows), version);
        };
        if (req.url === "/images") {
          if (typeof input.data !== "string") return reply(400);
          return reply(200, {
            id: pages.addImage(owner, Buffer.from(input.data, "base64")),
          });
        }
        if (req.url === "/pages/list")
          return reply(200, {
            pages: pages.list(owner).map(({ owner: by, ...page }) => ({
              ...page,
              mine: by === owner,
              owner:
                by === "admin"
                  ? "admin"
                  : rows.find((r) => r.id === by)?.name || "Tài khoản đã xóa",
            })),
          });
        if (req.url === "/pages/publish") {
          const known = pages
            .list(owner)
            .some((p) => p.owner === owner && p.itemId === input.itemId);
          const { id, title } = pages.publish(
            owner,
            input.itemId,
            input.config,
          );
          log(known ? "Cập nhật trang khách" : "Đăng trang khách", id, title);
          return reply(200, { id });
        }
        if (req.url === "/pages/unpublish") {
          const page = pages.find(String(input.id));
          if (!page || !pages.unpublish(owner, input.id)) return reply(404);
          log("Ngừng đăng trang khách", page.id, page.title);
          return reply(200);
        }
        return reply(404);
      }
      if (req.url === "/backup") {
        if (user !== "admin") return reply(403);
        if (process.env.ORBIT_TEST === "1") return reply(400);
        const file = ".orbit/backup-" + Date.now() + ".db";
        await backup(db, file);
        return reply(200, { file });
      }
      if (req.url?.startsWith("/file/")) {
        const row = rows.find((x) => x.id === req.url?.slice(6));
        if (!row?.filename || !allowed(row.kind)) return reply(404);
        const file = db
          .prepare("SELECT content FROM files WHERE id=?")
          .get(row.id);
        if (!file) return reply(404);
        res.writeHead(200, {
          "Content-Type": "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
          "Content-Disposition":
            "attachment; filename*=UTF-8''" + encodeURIComponent(row.filename),
        });
        return res.end(file.content as Uint8Array);
      }
      if (req.url === "/save") {
        const files = new Map<string, Buffer | null>();
        if (input.version !== version)
          return reply(409, {
            error: "Dữ liệu đã thay đổi. Hãy tải lại trang.",
          });
        if (
          !Array.isArray(input.changes) ||
          !input.changes.length ||
          input.changes.length > 2000
        )
          return reply(400);
        let seq = 0;
        for (const item of input.changes) {
          const { kind, id } = item;
          if (!allowed(kind) || kind === "log") return reply(403);
          const index = rows.findIndex((r) => r.id === id && r.kind === kind);
          if (id && index < 0) return reply(404);
          const old = rows[index];
          const r: Row = {
            kind,
            id: id || kind.toUpperCase() + "-" + (version + 1) + "-" + ++seq,
          };
          if (item.remove) {
            if (!old) return reply(400);
            rows.splice(index, 1);
            files.set(id, null);
          } else {
            for (const key of schema[kind].fields)
              if (key !== "password") r[key] = String(item[key] ?? "").trim();
            r.source = String(old?.source || item.source || "");
            if (schema[kind].fields.includes("link")) {
              r.filename = old?.filename || "";
              if (item.upload) {
                const file = Buffer.from(item.upload, "base64");
                if (
                  !file.length ||
                  file.length > 10485760 ||
                  typeof item.filename !== "string" ||
                  !item.filename.trim()
                )
                  throw Error("Tệp phải có dung lượng tối đa 10 MB");
                r.filename = item.filename.replace(/[\\/]/g, "_");
                files.set(r.id, file);
              } else if (item.detach) {
                r.filename = "";
                files.set(r.id, null);
              }
            }
            if (kind === "account") {
              if (item.password) {
                if (
                  typeof item.password !== "string" ||
                  item.password.length < 10 ||
                  item.password.length > 256
                )
                  throw Error("Mật khẩu cần 10–256 ký tự");
                r.salt = token();
                r.hash = scryptSync(item.password, r.salt, 32).toString("hex");
              } else if (old) {
                r.salt = old.salt;
                r.hash = old.hash;
              } else throw Error("Cần mật khẩu");
            }
            if (old) rows[index] = r;
            else rows.unshift(r);
          }
          rows.unshift({
            kind: "log",
            id: "LOG-" + token().slice(0, 16),
            date: today(),
            owner: user,
            source: r.id,
            name:
              (item.remove ? "Xóa " : old ? "Sửa " : "Tạo ") +
              schema[kind].title,
            note: new Date().toISOString() + " · " + (r.name || old?.name),
          });
        }
        validate(rows);
        db.exec("BEGIN IMMEDIATE");
        try {
          if (!save.run(JSON.stringify(rows), version).changes) {
            db.exec("ROLLBACK");
            return reply(409);
          }
          for (const [id, content] of files) {
            if (content)
              db.prepare("INSERT OR REPLACE INTO files VALUES(?,?)").run(
                id,
                content,
              );
            else db.prepare("DELETE FROM files WHERE id=?").run(id);
          }
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
        version++;
      }
      reply(200, {
        version,
        user,
        role,
        projectOptions:
          allowed("design") && !allowed("project")
            ? rows
                .filter((r) => r.kind === "project")
                .map(({ id, name }) => ({ id, name, kind: "project" }))
            : undefined,
        rows: rows
          .filter((r) => allowed(r.kind))
          .map((r) => {
            const safe = { ...r };
            delete safe.hash;
            delete safe.salt;
            return safe;
          }),
      });
    } catch (e) {
      reply(400, {
        error: e instanceof Error ? e.message : "Dữ liệu không hợp lệ",
      });
    }
  });
}
export default defineConfig({
  resolve: { alias: designableAlias },
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/.orbit/**",
        "**/*.db*",
      ],
    },
    watch: { ignored: ["**/.orbit/**"] },
  },
  plugins: [
    react(),
    {
      name: "orbit-api",
      configureServer: setup,
      configurePreviewServer: setup,
    },
  ],
});
