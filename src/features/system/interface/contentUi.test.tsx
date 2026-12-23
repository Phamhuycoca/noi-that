// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import InterfaceDesigner from "./index";
import { Renderer } from "./Renderer";
import { contentKinds, type ContentKind, type ContentMap } from "./content";
import {
  allFields,
  emptyConfig,
  makeContent,
  makeField,
  parseConfig,
  type ContentField,
  type DesignerConfig,
} from "./model";
import { newItem } from "./library";

const image = "0123456789abcdef0123456789abcdef";
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
const widget = <K extends ContentKind>(kind: K, content: ContentMap[K]) =>
  ({ ...makeContent(kind), content }) as ContentField;
const show = (...fields: DesignerConfig["fields"]) =>
  render(<Renderer readOnly config={{ ...emptyConfig, fields }} />);

function openInterface(user: string, ...items: ReturnType<typeof newItem>[]) {
  if (!items.length)
    items = [newItem("interface", { ...emptyConfig, title: "Trang" })];
  localStorage.setItem(
    `orbit:interfaces:v2:${user}`,
    JSON.stringify({ version: 2, items }),
  );
  render(<InterfaceDesigner user={user} />);
  fireEvent.click(screen.getByRole("button", { name: "Thiết kế" }));
}
function saved(user: string): DesignerConfig {
  fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));
  return JSON.parse(
    localStorage.getItem(`orbit:interfaces:v2:${user}`)!,
  ).items.find((item: { kind: string }) => item.kind === "interface").config;
}
const contents = (config: DesignerConfig) =>
  allFields(config).map((field) => (field as ContentField).content);

it("shows the content of every widget", () => {
  show(
    widget("Heading", { text: "Tủ bếp", level: 1, align: "center" }),
    widget("Paragraph", { text: "Gỗ tự nhiên", align: "left" }),
    widget("Notice", {
      title: "Khuyến mãi",
      text: "Đến 30/1",
      tone: "success",
    }),
    widget("Tags", { items: ["Sồi", "Óc chó"], color: "gold" }),
    widget("Product", {
      image,
      alt: "Ảnh tủ",
      name: "Tủ A1",
      price: "12.000.000 đ",
      text: "Cánh phẳng",
      link: "https://example.com/a1",
    }),
    widget("DataTable", { columns: ["Hạng mục"], rows: [["Tủ trên"]] }),
    widget("Specs", { items: [{ label: "Dày", value: "18 mm" }] }),
    widget("Metric", { label: "Hotline", value: "0901234567", unit: "" }),
    widget("Process", {
      steps: [{ title: "Khảo sát", text: "Trong ngày" }],
      current: null,
    }),
    widget("Faq", { items: [{ question: "Bảo hành?", answer: "24 tháng" }] }),
    widget("LinkButton", {
      text: "Gọi ngay",
      link: "tel:0901234567",
      primary: true,
      align: "left",
    }),
    widget("Line", { text: "Liên hệ" }),
  );
  expect(
    screen.getByRole("heading", { name: "Tủ bếp", level: 1 }),
  ).toBeTruthy();
  for (const text of [
    "Gỗ tự nhiên",
    "Khuyến mãi",
    "Đến 30/1",
    "Óc chó",
    "Tủ A1",
    "12.000.000 đ",
    "Cánh phẳng",
    "Hạng mục",
    "Tủ trên",
    "18 mm",
    "0901234567",
    "Khảo sát",
    "Trong ngày",
    "Bảo hành?",
    "Liên hệ",
  ])
    expect(screen.getByText(text), text).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Gọi ngay" }).getAttribute("href"),
  ).toBe("tel:0901234567");
  const more = screen.getByRole("link", { name: "Xem chi tiết: Tủ A1" });
  expect(more.getAttribute("rel")).toBe("noopener noreferrer");
  expect(more.getAttribute("target")).toBe("_blank");
  expect(screen.getByRole("img", { name: "Ảnh tủ" }).getAttribute("src")).toBe(
    `/api/public/image/${image}`,
  );
});

it("treats markup and expressions as plain text", () => {
  show(
    widget("Paragraph", { text: "<b>đậm</b> {{1 + 1}}", align: "left" }),
    widget("Heading", { text: "{{$form}}", level: 2, align: "left" }),
  );
  expect(screen.getByText("<b>đậm</b> {{1 + 1}}")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "{{$form}}" })).toBeTruthy();
});

it("replaces a missing picture with its description", () => {
  show(widget("Picture", { image, alt: "Phòng bếp", fit: "cover" }));
  fireEvent.error(screen.getByRole("img", { name: "Phòng bếp" }));
  expect(screen.queryByRole("img", { name: "Phòng bếp" })).toBeNull();
  expect(screen.getByText("Phòng bếp")).toBeTruthy();
});

it("offers form checking only when there is something to fill in", () => {
  const name = "Kiểm tra biểu mẫu";
  show(makeField("Input"));
  expect(screen.queryByRole("button", { name })).toBeNull();
  cleanup();
  render(
    <Renderer config={{ ...emptyConfig, fields: [makeContent("Heading")] }} />,
  );
  expect(screen.queryByRole("button", { name })).toBeNull();
  cleanup();
  render(
    <Renderer config={{ ...emptyConfig, fields: [makeField("Input")] }} />,
  );
  expect(screen.getByRole("button", { name })).toBeTruthy();
});

it("lists content and input widgets separately and adds every content widget", () => {
  openInterface("palette");
  expect(screen.getByRole("heading", { name: "Nội dung" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Nhập liệu" })).toBeTruthy();
  for (const name of Object.values(contentKinds))
    fireEvent.click(screen.getByRole("button", { name: `Thêm ${name}` }));
  expect(saved("palette").fields.map((field) => field.kind)).toEqual(
    Object.keys(contentKinds),
  );
}, 60000);

it("edits text, lists and tables", () => {
  openInterface("edit");
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Thêm Tiêu đề" }));
  type("Nội dung chữ", "Tủ bếp");
  expect(screen.getByRole("button", { name: "Cấu hình Tủ bếp" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Thêm Nhãn" }));
  type("Nhãn (mỗi dòng một nhãn)", "Sồi\nTần bì");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Bảng" }));
  type("Tên cột (cách nhau bằng dấu |)", "Hạng mục | Giá | Ghi chú");
  type("Các hàng (mỗi dòng một hàng)", "Tủ trên | 5tr\nTủ dưới\t6tr\tCó đá");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Hỏi đáp thu gọn" }));
  fireEvent.click(screen.getByRole("button", { name: "Thêm câu hỏi" }));
  type("Câu hỏi 2", "Giao hàng?");
  fireEvent.click(screen.getByRole("button", { name: "Xóa câu hỏi 1" }));
  const [heading, tags, table, faq] = contents(saved("edit"));
  expect(heading).toMatchObject({ text: "Tủ bếp" });
  expect(tags).toMatchObject({ items: ["Sồi", "Tần bì"] });
  expect(table).toEqual({
    columns: ["Hạng mục", "Giá", "Ghi chú"],
    rows: [
      ["Tủ trên", "5tr", ""],
      ["Tủ dưới", "6tr", "Có đá"],
    ],
  });
  expect(faq).toMatchObject({ items: [{ question: "Giao hàng?" }] });
});

it("uploads a picture without losing edits made meanwhile", async () => {
  const calls: string[] = [];
  let finish: (response: unknown) => void = () => {};
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/pages/list")
      return { ok: true, status: 200, json: async () => ({ pages: [] }) };
    calls.push(url);
    return new Promise((resolve) => (finish = resolve));
  });
  openInterface("upload");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ảnh" }));
  fireEvent.change(screen.getByLabelText("Chọn tệp ảnh"), {
    target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
  });
  await waitFor(() => expect(calls).toEqual(["/api/images"]));
  fireEvent.change(screen.getByLabelText("Mô tả ảnh"), {
    target: { value: "Phòng bếp" },
  });
  finish({ ok: true, json: async () => ({ id: image }) });
  await waitFor(() =>
    expect(contents(saved("upload"))[0]).toMatchObject({
      image,
      alt: "Phòng bếp",
    }),
  );
});

it("explains a refused picture", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  openInterface("refuse");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ảnh" }));
  fireEvent.change(screen.getByLabelText("Chọn tệp ảnh"), {
    target: {
      files: [new File(["<svg/>"], "a.svg", { type: "image/svg+xml" })],
    },
  });
  await screen.findByText("Chỉ nhận ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.");
  expect(fetch).not.toHaveBeenCalledWith("/api/images", expect.anything());
});

it("edits content inside one block without touching its twin", () => {
  const component = newItem("component", {
    ...emptyConfig,
    title: "Thẻ",
    columns: 12,
    fields: [makeContent("Heading"), makeField("Input")],
  });
  openInterface("block-content", newItem("interface"), component);
  const add = screen.getByRole("button", { name: "Thêm component Thẻ" });
  fireEvent.click(add);
  fireEvent.click(add);
  fireEvent.change(screen.getByLabelText("Nội dung chữ"), {
    target: { value: "Tủ áo" },
  });
  const headings = () =>
    allFields(saved("block-content"))
      .filter((field) => field.kind === "Heading")
      .map((field) => (field as ContentField).content);
  expect(headings()).toMatchObject([{ text: "Tiêu đề" }, { text: "Tủ áo" }]);
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  expect(headings()).toMatchObject([{ text: "Tiêu đề" }, { text: "Tiêu đề" }]);
});

it("works on a plain http address, where crypto.randomUUID is missing", () => {
  vi.stubGlobal("crypto", {
    getRandomValues: crypto.getRandomValues.bind(crypto),
  });
  openInterface("plain-http", {
    id: "a",
    kind: "interface",
    updatedAt: new Date().toISOString(),
    config: { ...emptyConfig, title: "Trang" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Thêm Tiêu đề" }));
  fireEvent.click(screen.getByRole("button", { name: "Nhân bản Tiêu đề" }));
  const ids = saved("plain-http").fields.map((field) => field.id);
  expect(new Set(ids).size).toBe(2);
});

it("never evaluates unknown keys smuggled into the canvas size", () => {
  const canvasSize = {
    width: 900,
    height: 300,
    evil: "{{(globalThis.__ran = true)}}",
  };
  const config = { ...emptyConfig, fields: [makeContent("Line")], canvasSize };
  expect(parseConfig(config).canvasSize).toEqual({ width: 900, height: 300 });
  // Even an unparsed configuration must not run anything.
  render(<Renderer readOnly config={config} />);
  expect("__ran" in globalThis).toBe(false);
});

it("keeps the cells of a table while its column names are retyped", () => {
  openInterface("columns");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Bảng" }));
  const type = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  type(/^Các hàng/, "Tủ dưới | 5 triệu\nTủ trên | 4 triệu");
  for (const value of ["H", "Hạng", "Hạng | G", "Hạng | Giá"])
    type(/^Tên cột/, value);
  fireEvent.blur(screen.getByLabelText(/^Tên cột/));
  expect(contents(saved("columns"))[0]).toEqual({
    columns: ["Hạng", "Giá"],
    rows: [
      ["Tủ dưới", "5 triệu"],
      ["Tủ trên", "4 triệu"],
    ],
  });
});

it("does not keep the old address behind a refused link", () => {
  openInterface("links");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Nút" }));
  const type = (value: string) =>
    fireEvent.change(screen.getByLabelText("Link"), { target: { value } });
  const link = () =>
    (contents(saved("links"))[0] as ContentMap["LinkButton"]).link;
  type("https://cu.vn/a");
  expect(link()).toBe("https://cu.vn/a");
  for (const refused of ["zalo.me/0901234567", "javascript:alert(1)"]) {
    type(refused);
    expect(screen.getByText(/Hiện chưa có link/)).toBeTruthy();
    expect(link()).toBe("");
  }
  type("tel:0901 234 567");
  expect(link()).toBe("tel:0901234567");
});

it("does not let a list shift under a running upload", async () => {
  let finish: ((response: unknown) => void) | undefined;
  vi.stubGlobal("fetch", (url: string) =>
    url === "/api/images"
      ? new Promise((resolve) => (finish = resolve))
      : Promise.reject(new Error("offline")),
  );
  openInterface("gallery-upload");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Băng ảnh trượt" }));
  fireEvent.click(screen.getByRole("button", { name: "Thêm ảnh" }));
  const remove = () =>
    screen.getByRole("button", { name: "Xóa ảnh 1" }) as HTMLButtonElement;
  expect(remove().disabled).toBe(false);
  fireEvent.change(screen.getByLabelText("Chọn tệp ảnh 2"), {
    target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
  });
  await waitFor(() => expect(finish).toBeTruthy());
  expect(remove().disabled).toBe(true);
  finish!({ ok: true, json: async () => ({ id: image }) });
  await waitFor(() => expect(remove().disabled).toBe(false));
});

it("says what a table leaves out", () => {
  openInterface("rows");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Bảng" }));
  const rows = screen.getByLabelText(/^Các hàng/);
  const type = (count: number, line: string) =>
    fireEvent.change(rows, {
      target: { value: Array(count).fill(line).join("\n") },
    });
  type(62, "Tủ | 5tr");
  fireEvent.blur(rows);
  expect(screen.getByText(/Chỉ giữ 50 hàng đầu, đã bỏ 12 hàng/)).toBeTruthy();
  type(2, "Tủ | 5tr | Có đá");
  expect(screen.getByText(/có nhiều ô hơn số cột/)).toBeTruthy();
  type(2, "Tủ | 5tr");
  expect(screen.queryByText(/Chỉ giữ|nhiều ô hơn/)).toBeNull();
});

it("lets a viewer stop a moving gallery, and respects reduced motion", () => {
  const gallery = widget("Gallery", {
    images: [
      { image, alt: "Một" },
      { image, alt: "Hai" },
    ],
    autoplay: true,
  });
  show(gallery);
  fireEvent.click(screen.getByRole("button", { name: "Dừng chạy ảnh" }));
  expect(screen.getByRole("button", { name: "Chạy ảnh" })).toBeTruthy();
  cleanup();
  const { matchMedia } = window;
  window.matchMedia = ((query: string) => ({
    ...matchMedia(query),
    matches: query.includes("reduced-motion"),
  })) as typeof matchMedia;
  try {
    show(gallery);
    expect(screen.getByRole("button", { name: "Chạy ảnh" })).toBeTruthy();
  } finally {
    window.matchMedia = matchMedia;
  }
});

it("starts resizing a product card from its picture height", () => {
  openInterface("product-size");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Thẻ sản phẩm" }));
  fireEvent.keyDown(
    screen.getByRole("button", { name: "Đổi kích thước Tên sản phẩm" }),
    { key: "ArrowDown" },
  );
  expect(allFields(saved("product-size"))[0].height).toBe(248);
});

it("imports a backup larger than a page may be", async () => {
  openInterface("backup");
  const config = {
    ...emptyConfig,
    title: "Bản sao lớn",
    fields: [makeContent("Line")],
  };
  const file = new File(
    [JSON.stringify(config) + " ".repeat(300_000)],
    "sao-luu.json",
  );
  file.text = async () => JSON.stringify(config);
  fireEvent.change(document.querySelector('input[accept*="json"]')!, {
    target: { files: [file] },
  });
  await screen.findByText(/Đã nhập cấu hình/);
});
