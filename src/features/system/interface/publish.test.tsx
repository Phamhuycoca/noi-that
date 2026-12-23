// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import InterfaceDesigner from "./index";
import {
  emptyConfig,
  makeContent,
  makeField,
  type ContentField,
  type DesignerConfig,
} from "./model";
import { newItem } from "./library";

type Page = {
  id: string;
  itemId: string;
  title: string;
  config: DesignerConfig;
  updatedAt: string;
  mine: boolean;
  owner: string;
};
let pages: Page[];
let calls: string[];
let failing: string[];
const id = "0123456789abcdef0123456789abcdef";
beforeEach(() => {
  pages = [];
  calls = [];
  failing = [];
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    const path = url.replace("/api/pages/", "");
    const body = JSON.parse(init.body);
    calls.push(path);
    if (failing.includes(path))
      return { ok: false, status: 400, json: async () => ({ error: "Hỏng" }) };
    if (path === "publish") {
      pages = pages.filter((page) => page.itemId !== body.itemId);
      pages.push(published(body.itemId, body.config));
    }
    if (path === "unpublish")
      pages = pages.filter((page) => page.id !== body.id);
    return {
      ok: true,
      status: 200,
      json: async () => (path === "list" ? { pages: [...pages] } : { id }),
    };
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
const published = (itemId: string, config: DesignerConfig): Page => ({
  id,
  itemId,
  title: config.title,
  config: JSON.parse(JSON.stringify(config)),
  updatedAt: new Date().toISOString(),
  mine: true,
  owner: "admin",
});
const page = (fields = [makeContent("Heading")]): DesignerConfig => ({
  ...emptyConfig,
  title: "Tủ bếp",
  fields,
});
function open(user: string, config?: DesignerConfig, live?: DesignerConfig) {
  const item = config && newItem("interface", config);
  if (item && live) pages = [published(item.id, live)];
  localStorage.setItem(
    `orbit:interfaces:v2:${user}`,
    JSON.stringify({ version: 2, items: item ? [item] : [] }),
  );
  render(<InterfaceDesigner user={user} />);
}
const button = (name: string) => screen.findByRole("button", { name });
const link = `${window.location.origin}/p/${id}`;

it("publishes a saved interface and shows its link with a localhost warning", async () => {
  open("publish", page());
  fireEvent.click(await button("Xuất bản"));
  const field = await screen.findByLabelText("Link cho khách");
  expect((field as HTMLInputElement).value).toBe(link);
  expect(screen.getByText(/Link này chỉ mở được trên máy này/)).toBeTruthy();
  expect(await screen.findByText("Đang đăng")).toBeTruthy();
  expect(calls).toEqual(["list", "publish", "list"]);
});

it("asks before publishing a page with inputs that send nothing", async () => {
  open("inputs", { ...page(), fields: [makeField("Input")] });
  fireEvent.click(await button("Xuất bản"));
  await screen.findByText(
    /Khách điền vào các ô nhập liệu cũng không gửi đi đâu/,
  );
  expect(calls).not.toContain("publish");
  fireEvent.click(await button("Vẫn đăng"));
  await waitFor(() => expect(calls).toContain("publish"));
});

it("does not offer to publish an empty page", async () => {
  open("empty", { ...page(), fields: [] });
  expect(((await button("Xuất bản")) as HTMLButtonElement).disabled).toBe(true);
});

it("blocks publishing while there are unsaved changes, then updates the live page", async () => {
  const config = page();
  open("changes", config, config);
  await screen.findByText("Đang đăng");
  fireEvent.click(await button("Thiết kế"));
  fireEvent.click(await button("Thêm Đường kẻ"));
  const update = (await button("Cập nhật bản đăng")) as HTMLButtonElement;
  expect(update.disabled).toBe(true);
  expect(screen.getByText("Lưu cấu hình trước khi đăng.")).toBeTruthy();
  fireEvent.click(await button("Lưu cấu hình"));
  expect(await screen.findByText("Có thay đổi chưa đăng")).toBeTruthy();
  expect(calls).toEqual(["list"]);
  fireEvent.click(await button("Cập nhật bản đăng"));
  expect(await screen.findByText("Đang đăng")).toBeTruthy();
  expect(pages[0].config.fields).toHaveLength(2);
});

it("stops publishing only after confirmation", async () => {
  open("stop", page(), page());
  fireEvent.click(await button("Ngừng đăng"));
  expect(calls).not.toContain("unpublish");
  fireEvent.click(await button("Ngừng đăng ngay"));
  await waitFor(() => expect(pages).toHaveLength(0));
  expect(await button("Xuất bản")).toBeTruthy();
});

async function confirmDelete() {
  fireEvent.click(await button("Xóa"));
  await screen.findByText(/Trang khách sẽ ngừng ngay/);
  fireEvent.click(screen.getAllByRole("button", { name: "Xóa" }).at(-1)!);
}
const card = () => screen.queryByRole("article", { name: "Giao diện Tủ bếp" });

it("takes the page down before deleting its interface", async () => {
  const config = page();
  open("delete", config, config);
  await screen.findByText("Đang đăng");
  await confirmDelete();
  await waitFor(() => expect(card()).toBeNull());
  expect(pages).toHaveLength(0);
});

it("deletes nothing when the page cannot be taken down", async () => {
  const config = page();
  open("delete-fails", config, config);
  await screen.findByText("Đang đăng");
  failing = ["unpublish"];
  await confirmDelete();
  await screen.findByText(/Chưa xóa giao diện/);
  expect(card()).toBeTruthy();
  expect(pages).toHaveLength(1);
});

it("manages a page whose draft is not in this browser", async () => {
  pages = [published("elsewhere", page())];
  open("no-draft");
  fireEvent.click(
    await screen.findByRole("tab", { name: "Trang đã đăng (1)" }),
  );
  const card = screen.getByRole("article", { name: "Trang Tủ bếp" });
  expect(
    within(card).getByText("Bản nháp không có trong trình duyệt này."),
  ).toBeTruthy();
  fireEvent.click(within(card).getByRole("button", { name: "Ngừng đăng" }));
  fireEvent.click(await button("Ngừng đăng ngay"));
  await waitFor(() => expect(pages).toHaveLength(0));
});

it("explains when published pages cannot be loaded and retries", async () => {
  failing = ["list"];
  open("offline", page());
  fireEvent.click(await screen.findByRole("tab", { name: "Trang đã đăng" }));
  await screen.findByText(/Không tải được danh sách trang/);
  failing = [];
  fireEvent.click(await button("Thử lại"));
  expect(await screen.findByText("Chưa có trang nào được đăng.")).toBeTruthy();
});

it("keeps an interface when its published state cannot be checked", async () => {
  open("unknown", page());
  await button("Xuất bản");
  // Published meanwhile from another tab, and the server is now unreachable.
  failing = ["list"];
  fireEvent.click(await button("Xóa"));
  const confirm = () =>
    screen.getAllByRole("button", { name: "Xóa" }).at(-1) as HTMLElement;
  await waitFor(() =>
    expect(screen.getAllByRole("button", { name: "Xóa" })).toHaveLength(2),
  );
  fireEvent.click(confirm());
  await screen.findByText(/Chưa xóa giao diện/);
  expect(
    screen.getByRole("article", { name: "Giao diện Tủ bếp" }),
  ).toBeTruthy();
});

it("does not quietly replace a link that was taken down elsewhere", async () => {
  open("taken-down", page(), page());
  const update = await button("Cập nhật bản đăng");
  pages = [];
  fireEvent.click(update);
  await screen.findByText(/đã bị ngừng đăng ở nơi khác/);
  expect(calls).not.toContain("publish");
  // The spinner is still part of the name while it fades out.
  expect(await screen.findByRole("button", { name: /Xuất bản$/ })).toBeTruthy();
});

it("lists unfinished widgets before publishing", async () => {
  open(
    "unfinished",
    page([
      makeContent("LinkButton"),
      makeContent("Product"),
      makeContent("Heading"),
    ]),
  );
  fireEvent.click(await button("Xuất bản"));
  await screen.findByText(/Liên hệ tư vấn: chưa có link/);
  expect(screen.getByText(/Tên sản phẩm: chưa có ảnh/)).toBeTruthy();
  expect(screen.queryByText(/ô nhập liệu cũng không gửi/)).toBeNull();
  expect(calls).not.toContain("publish");
  fireEvent.click(await button("Vẫn đăng"));
  await waitFor(() => expect(calls).toContain("publish"));
});

it("offers no publishing while the published state is unknown", async () => {
  failing = ["list"];
  const config = page();
  open("unknown-state", config, config);
  await screen.findByText(/Chưa kiểm tra được trang đang đăng/);
  expect(screen.queryByRole("button", { name: "Xuất bản" })).toBeNull();
  failing = [];
  fireEvent.click(await button("Thử lại"));
  await screen.findByText("Đang đăng");
});

it("says how much a page is over the size limit", async () => {
  const long = makeContent("Paragraph") as ContentField;
  const fields = Array.from({ length: 30 }, (_, index) => ({
    ...long,
    id: `long-${index}`,
    content: { text: "ở".repeat(5000), align: "left" },
  })) as ContentField[];
  open("heavy", page(fields));
  fireEvent.click(await button("Xuất bản"));
  await screen.findByText(/Trang nặng 4\d\d KB, tối đa 200 KB/);
  expect(calls).not.toContain("publish");
});
