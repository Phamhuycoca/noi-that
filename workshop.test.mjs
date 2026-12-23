import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";
import { randomUUID } from "node:crypto";
import { schema, roles, today, total, stock } from "./src/model.ts";
process.env.ADMIN_PASSWORD = randomUUID();
process.env.ORBIT_TEST = "1";
const server = await preview({ preview: { host: "127.0.0.1", port: 4291 } });
const origin = server.resolvedUrls.local[0].slice(0, -1);
let browser,
  cookie = "",
  version = 0;
async function api(path, body, status = 200) {
  const res = await fetch(origin + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { cookie, origin, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  const data = await res.json();
  assert.equal(res.status, status, JSON.stringify(data).slice(0, 180));
  return data;
}
async function save(kind, fields = {}, status = 200) {
  const changes = [
    {
      kind,
      name: "Test " + kind,
      status: schema[kind].statuses[0],
      date: today(),
      ...fields,
    },
  ];
  const result = await api("save", { changes, version }, status);
  if (status === 200) {
    version = result.version;
    return result.rows.find((r) => r.kind === kind);
  }
}
try {
  await api("state", null, 401);
  await api("login", {
    username: "admin",
    password: process.env.ADMIN_PASSWORD,
  });
  const customer = (await save("customer")).id;
  const project = (
    await save("project", {
      customer,
      filename: "test.txt",
      upload: Buffer.from("demo").toString("base64"),
    })
  ).id;
  assert.equal(
    await (
      await fetch(origin + "/api/file/" + project, { headers: { cookie } })
    ).text(),
    "demo",
  );
  const items = JSON.stringify([
    {
      unit: "m²",
      qty: "2",
      length: "2000",
      width: "500",
      price: "500000",
      name: "MDF",
    },
  ]);
  for (const k of ["quote", "contract", "order"]) {
    const row = await save(k, {
      customer,
      project,
      items,
      discount: "10",
      vat: "10",
    });
    assert.equal(total(row), 990000);
    if (k === "order") {
      const order = row.id;
      await save("job", { qty: "1", order });
      await save("delivery", { order });
      await save("income", { order, amount: "200000", account: "Bank" });
    }
  }
  const warehouse = (await save("warehouse")).id;
  const material = (await save("material", { unit: "Tấm", price: "200000" }))
    .id;
  await save("in", { material, warehouse, qty: "8" });
  await save("out", { material, warehouse, qty: "9" }, 400);
  await save("out", { material, warehouse, qty: "3" });
  assert.equal(stock((await api("state")).rows, material), 5);
  await save("customer", { id: customer, remove: true }, 400);
  await save("account", {
    name: "store",
    role: "Thủ kho",
    password: process.env.ADMIN_PASSWORD,
  });
  await api("logout", {});
  await api("state", null, 401);
  const store = await api("login", {
    username: "store",
    password: process.env.ADMIN_PASSWORD,
  });
  assert.ok(
    store.rows.every((r) => roles[store.role].includes(schema[r.kind].group)),
  );
  await save("income", { amount: "300" }, 403);
  assert.equal(
    (await fetch(origin + "/api/file/" + project, { headers: { cookie } }))
      .status,
    404,
  );
  const storePassword = randomUUID();
  await api("password", {
    current: process.env.ADMIN_PASSWORD,
    next: storePassword,
  });
  await api("state", null, 401);
  console.log("API OK");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.goto(origin + "/admin/sales/customer");
  await page.waitForURL(origin + "/login");
  await page.locator("#username").fill("admin");
  await page.locator("#password").fill(process.env.ADMIN_PASSWORD);
  await page.locator("button[type=submit]").click();
  await page.locator("nav").waitFor();
  await page.waitForURL(origin + "/admin/sales/customer");
  await page.getByText("Thêm mới", { exact: true }).click();
  await page.locator(".fields input").first().fill("Khách kiểm thử");
  await page.getByText("Lưu thông tin").click();
  await page.getByText("Khách kiểm thử", { exact: true }).waitFor();
  await page.locator("nav").getByText("Báo giá", { exact: true }).click();
  await page.waitForURL(origin + "/admin/sales/quote");
  await page.goBack();
  await page.getByText("Khách kiểm thử", { exact: true }).waitFor();
  await page.goForward();
  await page.waitForURL(origin + "/admin/sales/quote");
  await page.getByText("Xem", { exact: true }).first().click();
  await page.locator(".paper").waitFor();
  assert.ok(new URL(page.url()).searchParams.has("id"));
  await page.reload();
  await page.locator(".paper").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".paper").waitFor({ state: "hidden" });
  const groups = page.locator("nav .ant-menu-submenu-title");
  let visited = 0;
  const paths = new Set();
  for (const group of await groups.all()) {
    if ((await group.getAttribute("aria-expanded")) !== "true")
      await group.click();
    const entries = group.locator("..").locator("li.ant-menu-item");
    await entries.first().waitFor();
    for (const entry of await entries.all()) {
      const label = (await entry.innerText()).trim();
      await entry.click();
      await page
        .locator(".heading h2")
        .getByText(label, { exact: true })
        .or(page.locator(".heading h2").filter({ hasText: label }))
        .first()
        .waitFor();
      visited++;
      paths.add(new URL(page.url()).pathname);
    }
  }
  assert.equal(paths.size, 63);
  assert.equal(
    await page
      .locator(".ant-menu-submenu-arrow")
      .first()
      .evaluate((arrow) => getComputedStyle(arrow).borderTopWidth),
    "0px",
    "the logo style must not reach the menu arrows",
  );
  console.log(visited, "menu screens OK");
  await page.setViewportSize({ width: 1600, height: 950 });
  await page.goto(origin + "/admin/system/interface-designer");
  await page
    .getByRole("button", { name: "Tạo giao diện", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Thêm Ô nhập văn bản", exact: true })
    .click();
  await page
    .getByLabel("Nhãn hiển thị", { exact: true })
    .fill("Tên khách hàng");
  const paletteHandle = page.getByRole("button", {
    name: "Kéo Ô nhập số",
    exact: true,
  });
  await paletteHandle.scrollIntoViewIfNeeded();
  const palette = await paletteHandle.boundingBox();
  const canvas = await page.locator(".interface-canvas").boundingBox();
  await page.mouse.move(
    palette.x + palette.width / 2,
    palette.y + palette.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    canvas.x + canvas.width / 2,
    canvas.y + canvas.height - 30,
    { steps: 20 },
  );
  await page.mouse.up();
  await page
    .getByRole("button", { name: "Cấu hình Ô nhập số", exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Cấu hình Ô nhập số", exact: true })
    .focus();
  await page.keyboard.press("Alt+ArrowUp");
  const order = () =>
    page
      .locator(".interface-canvas [aria-label^='Cấu hình ']")
      .evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-label").slice(9)),
      );
  assert.deepEqual(await order(), ["Ô nhập số", "Tên khách hàng"]);
  await page.getByRole("button", { name: "Lưu cấu hình", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "Thiết kế", exact: true }).click();
  await page
    .getByRole("button", { name: "Cấu hình Tên khách hàng", exact: true })
    .waitFor();
  assert.equal(await page.locator(".interface-field").count(), 2);
  await page.getByRole("button", { name: "Xem trước", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByText("Tên khách hàng", { exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Kiểm tra biểu mẫu", exact: true })
    .click();
  await page
    .getByText(
      "Dữ liệu hợp lệ. Đây là bản xem trước, dữ liệu chưa được gửi lên máy chủ.",
      { exact: true },
    )
    .waitFor();
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Cấu hình Tên khách hàng", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Lưu trường thành component", exact: true })
    .click();
  await page
    .getByLabel("Tên component", { exact: true })
    .fill("Khối khách hàng");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Lưu component", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Danh sách", exact: true }).click();
  await page
    .getByRole("tab", { name: "Component của tôi (1)", exact: true })
    .click();
  await page
    .getByRole("article", { name: "Component Khối khách hàng", exact: true })
    .waitFor();
  await page.getByRole("tab", { name: "Giao diện (1)", exact: true }).click();
  await page
    .getByRole("button", { name: "Tạo giao diện", exact: true })
    .click();
  await page
    .getByLabel("Tên biểu mẫu", { exact: true })
    .fill("Giao diện tái sử dụng");
  const customPaletteHandle = page.getByRole("button", {
    name: "Kéo component Khối khách hàng",
    exact: true,
  });
  await customPaletteHandle.scrollIntoViewIfNeeded();
  const customPalette = await customPaletteHandle.boundingBox();
  const newCanvas = await page.locator(".interface-canvas").boundingBox();
  await page.mouse.move(
    customPalette.x + customPalette.width / 2,
    customPalette.y + customPalette.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(newCanvas.x + newCanvas.width / 2, newCanvas.y + 100, {
    steps: 20,
  });
  await page.mouse.up();
  await page
    .getByRole("button", { name: "Cấu hình Tên khách hàng", exact: true })
    .waitFor();
  assert.equal(await page.locator(".interface-field").count(), 1);
  await page.getByRole("button", { name: "Lưu cấu hình", exact: true }).click();
  await page.reload();
  await page
    .getByRole("article", {
      name: "Giao diện Giao diện tái sử dụng",
      exact: true,
    })
    .waitFor();
  assert.equal(await page.getByRole("article").count(), 2);
  await page
    .getByRole("article", {
      name: "Giao diện Giao diện tái sử dụng",
      exact: true,
    })
    .getByRole("button", { name: "Thiết kế", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cấu hình Tên khách hàng", exact: true })
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page
    .getByRole("article", {
      name: "Giao diện Giao diện tái sử dụng",
      exact: true,
    })
    .waitFor();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page
    .getByRole("article", {
      name: "Giao diện Giao diện tái sử dụng",
      exact: true,
    })
    .getByRole("button", { name: "Thiết kế", exact: true })
    .click();
  await page.locator(".interface-designer").waitFor();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  console.log("Interface designer drag, preview, persistence and mobile OK");
  await page.setViewportSize({ width: 1600, height: 950 });
  await page.reload();
  await page.getByRole("tab", { name: /^Component của tôi/ }).click();
  await page
    .getByRole("button", { name: "Tạo component", exact: true })
    .click();
  await page.getByLabel("Tên biểu mẫu", { exact: true }).fill("Thông tin giao");
  const drag = async (from, to) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 20 });
    await page.mouse.up();
  };
  const center = (box) => ({
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  });
  for (const name of ["Ô nhập văn bản", "Danh sách lựa chọn"]) {
    const handle = page.getByRole("button", { name: "Kéo " + name });
    await handle.scrollIntoViewIfNeeded();
    const area = await page.locator(".interface-canvas").boundingBox();
    await drag(center(await handle.boundingBox()), {
      x: area.x + area.width / 2,
      y: area.y + area.height - 30,
    });
    await page.getByRole("button", { name: "Cấu hình " + name }).waitFor();
  }
  assert.equal(await page.locator(".interface-field").count(), 2);
  const card = page.locator(".interface-field").first();
  const control = card.locator("input");
  const before = await control.boundingBox();
  const cardBefore = await card.boundingBox();
  const corner = page.getByRole("button", {
    name: "Đổi kích thước Ô nhập văn bản",
  });
  await page
    .getByRole("button", { name: "Cấu hình Ô nhập văn bản", exact: true })
    .click();
  await corner.scrollIntoViewIfNeeded();
  const level = center(await corner.boundingBox());
  // A hand never drags perfectly level; the height must stay automatic.
  await drag(level, { x: level.x + 100, y: level.y + 3 });
  assert.ok((await card.boundingBox()).width > cardBefore.width + 40);
  assert.equal(
    await page
      .getByLabel("Chiều cao widget (px)", { exact: true })
      .inputValue(),
    "",
    "a width drag froze the height",
  );
  await page.getByRole("button", { name: "Hoàn tác", exact: true }).click();
  await corner.scrollIntoViewIfNeeded();
  const grip = center(await corner.boundingBox());
  await drag(grip, { x: grip.x + 100, y: grip.y + 60 });
  const after = await control.boundingBox();
  assert.ok((await card.boundingBox()).width > cardBefore.width + 40);
  assert.ok(Math.abs(after.height - before.height - 60) <= 2);
  await page
    .getByRole("button", { name: "Thêm Công tắc", exact: true })
    .click();
  await page.getByLabel("Chiều cao widget (px)", { exact: true }).fill("100");
  await page
    .getByRole("button", { name: "Thêm Văn bản nhiều dòng", exact: true })
    .click();
  const areaHeight = await page
    .locator(".interface-field textarea")
    .evaluate((element) => element.offsetHeight);
  await page
    .getByRole("button", { name: "Lưu component", exact: true })
    .click();
  await page.reload();
  await page.getByRole("tab", { name: /^Component của tôi/ }).click();
  const saved = page.getByRole("article", { name: "Component Thông tin giao" });
  await saved.getByRole("button", { name: "Xem trước", exact: true }).click();
  const dialog = page.getByRole("dialog");
  // Formily wraps the input; the wrapper carries the chosen size.
  const previewed = dialog.locator(".ant-input-affix-wrapper").first();
  await previewed.waitFor();
  // offsetHeight ignores the dialog's opening scale animation.
  const size = (element) => [element.offsetWidth, element.offsetHeight];
  const [textWidth, textHeight] = await previewed.evaluate(size);
  assert.ok(Math.abs(textHeight - after.height) <= 2, `input ${textHeight}`);
  const [listWidth] = await dialog
    .locator(".ant-select")
    .first()
    .evaluate(size);
  assert.ok(textWidth > listWidth, `${textWidth} > ${listWidth}`);
  const [, frameHeight] = await dialog
    .locator(".ant-formily-item-control-content-component")
    .filter({ has: page.getByRole("switch") })
    .evaluate(size);
  assert.ok(Math.abs(frameHeight - 100) <= 2, `switch frame ${frameHeight}`);
  const [, previewArea] = await dialog.locator("textarea").evaluate(size);
  assert.ok(
    Math.abs(previewArea - areaHeight) <= 2,
    `text area ${previewArea}, designer ${areaHeight}`,
  );
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: /^Giao diện/ }).click();
  await page
    .getByRole("button", { name: "Tạo giao diện", exact: true })
    .click();
  await page.getByLabel("Tên biểu mẫu", { exact: true }).fill("Phiếu giao");
  const template = page.getByRole("button", {
    name: "Kéo component Thông tin giao",
  });
  await template.scrollIntoViewIfNeeded();
  const target = await page.locator(".interface-canvas").boundingBox();
  assert.ok(target.y + 100 > 0, "the canvas scrolled away from the palette");
  await drag(center(await template.boundingBox()), {
    x: target.x + target.width / 2,
    y: target.y + 100,
  });
  const placed = page.locator(".interface-block");
  await placed.waitFor();
  assert.equal(await placed.count(), 1);
  assert.equal(await page.locator(".interface-field").count(), 1);
  const placedInput = await placed.locator("input").first().boundingBox();
  assert.ok(Math.abs(placedInput.height - after.height) <= 2);
  await page
    .getByRole("button", { name: "Thêm Ô nhập văn bản", exact: true })
    .click();
  const mover = page.getByRole("button", {
    name: "Cấu hình Ô nhập văn bản",
    exact: true,
  });
  await mover.scrollIntoViewIfNeeded();
  const from = center(await mover.boundingBox());
  const over = center(await placed.boundingBox());
  // Escape gives up the move; without it the field lands before the block.
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(over.x, over.y, { steps: 20 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  const block = "khối Thông tin giao";
  assert.deepEqual(await order(), [block, "Ô nhập văn bản"]);
  const top = await placed.boundingBox();
  await drag(center(await mover.boundingBox()), {
    x: top.x + top.width / 2,
    y: top.y + 8,
  });
  assert.deepEqual(await order(), ["Ô nhập văn bản", block]);
  await page.getByRole("button", { name: "Hoàn tác", exact: true }).click();
  assert.deepEqual(await order(), [block, "Ô nhập văn bản"]);
  await page.getByRole("button", { name: "Lưu cấu hình", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await placed.waitFor();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  console.log("Multi-widget component resize and block OK");
  await page.setViewportSize({ width: 1600, height: 950 });
  await page.goto(origin + "/admin/engineering/planner");
  const planner = page.locator(".planner-workspace");
  assert.equal(await page.locator("iframe").count(), 0);
  await planner.locator(".module-item").first().click({ timeout: 20000 });
  await planner.locator(".konvajs-content canvas").first().waitFor();
  const has3d = await planner.locator("canvas[data-engine]").count();
  await page.getByText("Lưu vào công trình", { exact: true }).click();
  await page.locator(".ant-drawer .ant-select").first().click();
  await page
    .locator(".ant-select-item-option")
    .filter({ hasText: "Test project" })
    .click();
  await page.getByText("Lưu thông tin", { exact: true }).click();
  await page.locator(".ant-drawer").waitFor({ state: "hidden" });
  await page.locator(".planner-workspace a").click();
  await page.getByText("Mở 2D/3D", { exact: true }).click();
  await planner
    .locator(".konvajs-content canvas")
    .first()
    .waitFor({ timeout: 20000 });
  await page.getByText("Lưu phiên bản mới", { exact: true }).click();
  await page.locator(".ant-drawer textarea").waitFor();
  assert.match(
    await page.locator(".ant-drawer textarea").first().inputValue(),
    /^1 /,
  );
  console.log("Planner round trip OK, 3D canvases:", has3d);
  await page.goto(origin + "/admin/engineering/design");
  await page.setViewportSize({ width: 390, height: 844 });
  const current = page.url();
  await page.reload();
  await page.locator(".heading h2").waitFor();
  assert.equal(page.url(), current);
  await page.goto(origin + "/admin");
  await page.locator(".metrics").waitFor();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  const restricted = await browser.newPage();
  restricted.setDefaultTimeout(7000);
  await restricted.goto(origin + "/admin/system/account");
  await restricted.locator("#username").fill("store");
  await restricted.locator("#password").fill(storePassword);
  await restricted.locator("button[type=submit]").click();
  await restricted.waitForURL(origin + "/admin");
  await restricted.locator(".metrics").waitFor();
  await restricted.goto(origin + "/admin/inventory/material");
  await restricted.locator(".heading h2").waitFor();
  assert.equal(restricted.url(), origin + "/admin/inventory/material");
  console.log("Chrome desktop and mobile OK");
} finally {
  await browser?.close();
  await server.close();
}
