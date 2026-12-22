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
  assert.equal(paths.size, 62);
  console.log(visited, "menu screens OK");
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
