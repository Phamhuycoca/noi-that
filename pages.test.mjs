// Builds, publishes and views a customer page in Chrome. Run after `npm run build`.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { preview } from "vite";
import { chromium } from "playwright-core";
process.env.ADMIN_PASSWORD = randomUUID();
process.env.ORBIT_TEST = "1";
const shots = process.env.ORBIT_SHOTS;
const server = await preview({ preview: { host: "127.0.0.1", port: 4293 } });
const origin = server.resolvedUrls.local[0].slice(0, -1);
let browser;
function client() {
  let cookie = "";
  return async (path, body, status = 200) => {
    const res = await fetch(origin + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { cookie, origin, "content-type": "application/json" },
      body: body && JSON.stringify(body),
    });
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    assert.equal(res.status, status, path);
    return res.json();
  };
}
try {
  const guest = client();
  for (const path of [
    "images",
    "pages/list",
    "pages/publish",
    "pages/unpublish",
  ])
    await guest(path, {}, 401);
  await guest("public/page/" + "0".repeat(32), null, 404);
  await guest("public/page/" + "0".repeat(32), {}, 405);

  const admin = client();
  const password = process.env.ADMIN_PASSWORD;
  let { version } = await admin("login", { username: "admin", password });
  version = (
    await admin("save", {
      version,
      changes: [
        {
          kind: "account",
          name: "store",
          role: "Thủ kho",
          password,
          status: "Hoạt động",
          date: "2026-01-01",
        },
      ],
    })
  ).version;
  const store = client();
  await store("login", { username: "store", password });
  for (const path of [
    "images",
    "pages/list",
    "pages/publish",
    "pages/unpublish",
  ])
    await store(path, {}, 403);
  console.log("Page permissions OK");

  browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  const watch = (page) => {
    page.setDefaultTimeout(7000);
    page.on("pageerror", (error) => errors.push(error.message));
    return page;
  };
  const page = watch(
    await browser.newPage({ viewport: { width: 1600, height: 950 } }),
  );
  const button = (name, scope = page) =>
    scope.getByRole("button", { name, exact: true });
  await page.goto(origin + "/admin/system/interface-designer");
  await page.locator("#username").fill("admin");
  await page.locator("#password").fill(password);
  await page.locator("button[type=submit]").click();
  await button("Tạo giao diện").click();
  await page.getByLabel("Tên biểu mẫu", { exact: true }).fill("Tủ bếp gỗ sồi");

  // Drag the heading in; the rest is added with +.
  const handle = button("Kéo Tiêu đề");
  await handle.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await page.locator(".interface-canvas").boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 60, { steps: 20 });
  await page.mouse.up();
  await page
    .getByLabel("Nội dung chữ", { exact: true })
    .fill("Tủ bếp gỗ sồi trọn gói");
  await button("Thêm Ảnh").click();
  const photo = await page.screenshot();
  // Like a phone held upright: stored sideways, with a turn note and a location.
  const sideways = await page.screenshot({
    type: "jpeg",
    clip: { x: 0, y: 0, width: 400, height: 300 },
  });
  const note = Buffer.concat([
    Buffer.from("Exif\0\0MM\0*\0\0\0\x08", "latin1"),
    Buffer.from([0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0]),
    Buffer.from("GPS-SECRET"),
  ]);
  const phonePhoto = Buffer.concat([
    sideways.subarray(0, 2),
    Buffer.from([0xff, 0xe1, 0, note.length + 2]),
    note,
    sideways.subarray(2),
  ]);
  await page.getByLabel("Chọn tệp ảnh").setInputFiles({
    name: "bep.png",
    mimeType: "image/png",
    buffer: photo,
  });
  await page.getByLabel("Mô tả ảnh", { exact: true }).fill("Bếp mẫu");
  await page.locator(".interface-canvas img[alt='Bếp mẫu']").waitFor();
  for (const name of [
    "Đoạn văn",
    "Thông báo",
    "Nhãn",
    "Băng ảnh trượt",
    "Thẻ sản phẩm",
    "Bảng thông số",
    "Số liệu",
    "Các bước",
    "Hỏi đáp thu gọn",
    "Nút",
    "Đường kẻ",
    "Bảng",
  ]) {
    await button("Thêm " + name).click();
    if (name === "Đoạn văn")
      await page
        .getByLabel("Chiều cao widget (px)", { exact: true })
        .fill("300");
    if (name === "Băng ảnh trượt") {
      await button("Thêm ảnh").click();
      for (const index of [1, 2]) {
        await page.getByLabel(`Chọn tệp ảnh ${index}`).setInputFiles({
          name: "dien-thoai.jpg",
          mimeType: "image/jpeg",
          buffer: phonePhoto,
        });
        await page
          .getByRole("button", { name: `Đổi ảnh ${index}`, exact: true })
          .waitFor();
      }
      await page.getByLabel("Mô tả ảnh 1", { exact: true }).fill("Ảnh dọc");
    }
    if (name === "Bảng thông số")
      await page
        .getByLabel("Giá trị 1", { exact: true })
        .fill("Gỗ sồi trắng nhập khẩu, phủ dầu lau tự nhiên ".repeat(4).trim());
  }
  await page
    .getByLabel("Tên cột (cách nhau bằng dấu |)", { exact: true })
    .fill("Hạng mục|Vật liệu|Kích thước|Đơn vị|Đơn giá|Bảo hành|Ghi chú");
  await button("Lưu cấu hình").click();
  await button("Xuất bản").click();
  await page.getByText(/Liên hệ tư vấn: chưa có link/).waitFor();
  if (shots) await page.screenshot({ path: shots + "/warning.png" });
  await button("Vẫn đăng").click();
  const input = page.getByLabel("Link cho khách", { exact: true });
  await input.waitFor();
  const link = await input.inputValue();
  assert.match(link, new RegExp(`^${origin}/p/[a-f0-9]{32}$`));
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  if (shots) await page.screenshot({ path: shots + "/editor.png" });
  // Publishing wrote a log entry, yet a form opened earlier still saves.
  await admin("save", {
    version,
    changes: [
      {
        kind: "warehouse",
        name: "Kho thử",
        status: "Hoạt động",
        date: "2026-01-01",
      },
    ],
  });

  const data = await guest("public/page/" + link.slice(-32));
  assert.deepEqual(Object.keys(data).sort(), ["config", "title"]);

  // A customer: another browser profile, never signed in.
  const outside = await browser.newContext();
  const visitor = watch(await outside.newPage());
  const calls = [];
  const scripts = [];
  visitor.on("response", (response) => {
    if (response.url().endsWith(".js"))
      scripts.push(response.text().catch(() => ""));
  });
  visitor.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/api/")) calls.push(pathname);
  });
  const heading = visitor.getByRole("heading", { name: /trọn gói|giảm giá/ });
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await visitor.setViewportSize({ width, height });
    await visitor.goto(link);
    await heading.waitFor();
    const image = visitor.locator("img[alt='Bếp mẫu']");
    await image.scrollIntoViewIfNeeded();
    await visitor.waitForFunction(
      () => document.querySelector("img[alt='Bếp mẫu']")?.naturalWidth === 1600,
    );
    const size = await visitor.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      main: document.querySelector("main").getBoundingClientRect().width,
      grid: document
        .querySelector(".interface-form-grid")
        .getBoundingClientRect().width,
      columns: getComputedStyle(
        document.querySelector(".interface-form-grid"),
      ).gridTemplateColumns.split(" ").length,
    }));
    assert.ok(size.page <= width, `overflows at ${width}: ${size.page}`);
    const label = await visitor
      .locator(".ant-descriptions-item-label", { hasText: "Bảo hành" })
      .boundingBox();
    assert.ok(label.width >= 100, `label squeezed to ${label.width}`);
    // The app's own layout for <main> must not squeeze the page.
    assert.ok(size.grid >= Math.min(size.main - 60, 1100) - 1, size.grid);
    const framed = await visitor
      .locator(".interface-form-cell", { hasText: "Nhập nội dung giới thiệu" })
      .boundingBox();
    assert.ok(framed.height >= 300, `chosen height lost: ${framed.height}`);
    if (width === 390) assert.equal(size.columns, 1);
    // Widgets keep a gap, and the app's own table styles stay out.
    const look = await visitor.evaluate(() => ({
      gaps: [...document.querySelectorAll(".interface-form-cell")].map(
        (cell) => {
          const last = cell.lastElementChild;
          return [
            last.className,
            parseFloat(getComputedStyle(last).marginBottom),
          ];
        },
      ),
      tables: [...document.querySelectorAll(".interface-form-cell table")].map(
        (table) => [
          getComputedStyle(table).marginTop,
          getComputedStyle(
            table.querySelector("tbody td:nth-child(2)") ?? table,
          ).fontWeight,
        ],
      ),
    }));
    assert.deepEqual(
      look.gaps.filter(([, gap]) => gap < 20),
      [],
    );
    assert.equal(
      await visitor.locator(".ant-steps-item-active").count(),
      0,
      "steps without a current one must look alike",
    );
    assert.ok(look.tables.length >= 2);
    for (const table of look.tables) assert.deepEqual(table, ["0px", "400"]);
    if (shots)
      await visitor.screenshot({
        path: `${shots}/public-${width}.png`,
        fullPage: true,
      });
  }
  assert.equal(await visitor.title(), "Tủ bếp gỗ sồi");
  assert.equal(
    await visitor.locator('meta[name="robots"]').getAttribute("content"),
    "noindex",
  );
  assert.ok(calls.length);
  assert.deepEqual(
    calls.filter((path) => !path.startsWith("/api/public/")),
    [],
  );
  const turned = visitor.locator(
    ".slick-slide:not(.slick-cloned) img[alt='Ảnh dọc']",
  );
  assert.deepEqual(
    await turned.evaluate((img) => [img.naturalWidth, img.naturalHeight]),
    [300, 400],
    "a phone photo must stay upright",
  );
  const stored = Buffer.from(
    await (
      await fetch(origin + (await turned.getAttribute("src")))
    ).arrayBuffer(),
  );
  assert.ok(stored.length > 1000 && !stored.includes("GPS-SECRET"));
  await visitor.getByRole("button", { name: "Dừng chạy ảnh" }).click();
  const slide = () =>
    visitor.locator(".slick-active").first().getAttribute("data-index");
  await visitor.waitForTimeout(800);
  const stopped = await slide();
  await visitor.waitForTimeout(4000);
  assert.equal(await slide(), stopped, "the gallery kept moving");
  const loaded = await Promise.all(scripts);
  assert.ok(loaded.some((text) => text.length > 1000));
  assert.ok(
    loaded.every((text) => !text.includes("data-designer-node-id")),
    "customers load the designer",
  );
  console.log("Customer view on desktop and mobile OK");

  await page
    .locator(".interface-canvas")
    .getByRole("button", { name: /^Cấu hình .*trọn gói/ })
    .click();
  await page
    .getByLabel("Nội dung chữ", { exact: true })
    .fill("Tủ bếp gỗ sồi giảm giá");
  assert.ok(await button("Cập nhật bản đăng").isDisabled());
  await button("Lưu cấu hình").click();
  await page.getByText("Có thay đổi chưa đăng", { exact: true }).waitFor();
  await visitor.reload();
  await visitor.getByRole("heading", { name: /trọn gói/ }).waitFor();
  await button("Cập nhật bản đăng").click();
  await button("Vẫn đăng").click();
  await page.getByText("Đang đăng", { exact: true }).waitFor();
  await visitor.reload();
  await visitor.getByRole("heading", { name: /giảm giá/ }).waitFor();

  await button("Danh sách").click();
  await page.getByRole("tab", { name: "Trang đã đăng (1)" }).click();
  const card = page.getByRole("article", { name: "Trang Tủ bếp gỗ sồi" });
  await card.waitFor();
  if (shots) await page.screenshot({ path: shots + "/published.png" });
  await button("Ngừng đăng", card).click();
  await button("Ngừng đăng ngay").click();
  await page.getByText("Chưa có trang nào được đăng.").waitFor();
  await visitor.reload();
  await visitor
    .getByText("Trang này không tồn tại hoặc đã ngừng đăng.")
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Publish, update and stop OK");
} finally {
  await browser?.close();
  await server.close();
}
