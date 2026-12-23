// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, expect, it } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { TreeNode } from "@designable-next/core";
import InterfaceDesigner from "./index";
import { Renderer } from "./Renderer";
import { newItem, toBlock } from "./library";
import {
  allFields,
  components,
  emptyConfig,
  makeField,
  type ComponentKind,
  type DesignerConfig,
  type DesignerField,
  type InputField,
} from "./model";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it("treats expression-like labels and placeholders as literal text", () => {
  const field = {
    ...makeField("Input"),
    title: "{{1 + 1}}",
    placeholder: "{{2 + 2}}",
  };
  render(<Renderer config={{ ...emptyConfig, fields: [field] }} />);
  expect(screen.getByText("{{1 + 1}}")).toBeTruthy();
  expect(screen.getByPlaceholderText("{{2 + 2}}")).toBeTruthy();
});

it("adds, edits, reorders, undoes and persists components by account", async () => {
  const view = render(<InterfaceDesigner user="designer-test" />);
  fireEvent.click(screen.getByRole("button", { name: "Tạo giao diện" }));
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.change(screen.getByLabelText("Nhãn hiển thị"), {
    target: { value: "Tên khách hàng" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập số" }));
  fireEvent.click(screen.getByRole("button", { name: "Đưa Ô nhập số lên" }));
  fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));
  const saved = JSON.parse(
    localStorage.getItem("orbit:interfaces:v2:designer-test")!,
  );
  expect(
    saved.items[0].config.fields.map((f: { title: string }) => f.title),
  ).toEqual(["Ô nhập số", "Tên khách hàng"]);
  fireEvent.click(screen.getByRole("button", { name: "Xóa Ô nhập số" }));
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  expect(
    screen.getByRole("button", { name: "Cấu hình Ô nhập số" }),
  ).toBeTruthy();
  view.unmount();
  render(<InterfaceDesigner user="designer-test" />);
  fireEvent.click(screen.getByRole("button", { name: "Thiết kế" }));
  expect(
    screen.getByRole("button", { name: "Cấu hình Tên khách hàng" }),
  ).toBeTruthy();
  cleanup();
  render(<InterfaceDesigner user="different-user" />);
  expect(
    screen.queryByRole("button", { name: "Cấu hình Tên khách hàng" }),
  ).toBeNull();
  await waitFor(() =>
    expect(
      screen.getByText("Chưa có giao diện. Tạo giao diện đầu tiên để bắt đầu."),
    ).toBeTruthy(),
  );
});

it("creates reusable components and multiple independent interfaces that survive reload", () => {
  const view = render(<InterfaceDesigner user="library-test" />);
  fireEvent.click(screen.getByRole("tab", { name: "Component của tôi (0)" }));
  fireEvent.click(screen.getByRole("button", { name: "Tạo component" }));
  fireEvent.change(screen.getByLabelText("Tên biểu mẫu"), {
    target: { value: "Thông tin khách hàng" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.change(screen.getByLabelText("Nhãn hiển thị"), {
    target: { value: "Tên khách hàng" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lưu component" }));
  fireEvent.click(screen.getByRole("button", { name: "Danh sách" }));
  expect(
    screen.getByRole("article", { name: "Component Thông tin khách hàng" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "Giao diện (0)" }));
  fireEvent.click(screen.getByRole("button", { name: "Tạo giao diện" }));
  fireEvent.change(screen.getByLabelText("Tên biểu mẫu"), {
    target: { value: "Phiếu đặt hàng" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Thêm component Thông tin khách hàng" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Thêm component Thông tin khách hàng" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));
  const saved = JSON.parse(
    localStorage.getItem("orbit:interfaces:v2:library-test")!,
  );
  const fields = saved.items.find(
    (item: { kind: string }) => item.kind === "interface",
  ).config.fields;
  expect(fields).toHaveLength(2);
  expect(
    new Set(fields.map((field: { name: string }) => field.name)).size,
  ).toBe(2);
  expect(new Set(fields.map((field: { id: string }) => field.id)).size).toBe(2);
  fireEvent.click(screen.getByRole("button", { name: "Danh sách" }));
  fireEvent.click(screen.getByRole("button", { name: "Nhân bản" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  view.unmount();
  render(<InterfaceDesigner user="library-test" />);
  const card = screen.getByRole("article", {
    name: "Giao diện Phiếu đặt hàng",
  });
  fireEvent.click(within(card).getByRole("button", { name: "Thiết kế" }));
  expect(
    screen.getAllByRole("button", { name: "Cấu hình Tên khách hàng" }),
  ).toHaveLength(2);
});

it("migrates the original configuration to the list and preserves it when another is saved", () => {
  localStorage.setItem(
    "orbit:interface:v1:legacy-user",
    JSON.stringify({
      ...emptyConfig,
      title: "Giao diện cũ",
      fields: [makeField("Input")],
    }),
  );
  render(<InterfaceDesigner user="legacy-user" />);
  expect(
    screen.getByRole("article", { name: "Giao diện Giao diện cũ" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Tạo giao diện" }));
  fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));
  const saved = JSON.parse(
    localStorage.getItem("orbit:interfaces:v2:legacy-user")!,
  );
  expect(saved.items).toHaveLength(2);
  expect(
    saved.items.some(
      (item: { config: { title: string } }) =>
        item.config.title === "Giao diện cũ",
    ),
  ).toBe(true);
});

it("renders all Formily Antd controls and validates required fields", async () => {
  const fields = (Object.keys(components) as ComponentKind[]).map(makeField);
  fields[0].required = true;
  const { container } = render(
    <Renderer config={{ ...emptyConfig, fields }} />,
  );
  expect(container.querySelectorAll("input").length).toBeGreaterThanOrEqual(4);
  expect(screen.getByRole("switch")).toBeTruthy();
  expect(container.querySelector("textarea")).toBeTruthy();
  expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  expect(screen.getAllByRole("slider")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra biểu mẫu" }));
  await screen.findByText("Vui lòng kiểm tra các trường bắt buộc.");
  fireEvent.change(container.querySelector("input")!, {
    target: { value: "Khách hàng A" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra biểu mẫu" }));
  await screen.findByText(
    "Dữ liệu hợp lệ. Đây là bản xem trước, dữ liệu chưa được gửi lên máy chủ.",
  );
});

it("keeps an old grouped component in the component list", () => {
  localStorage.setItem(
    "orbit:interfaces:v2:controls-test",
    JSON.stringify({
      version: 2,
      items: [
        {
          id: "old-template",
          kind: "component",
          updatedAt: new Date().toISOString(),
          config: {
            ...emptyConfig,
            title: "Mẫu cũ",
            fields: [makeField("Input"), makeField("Select")],
          },
        },
      ],
    }),
  );
  render(<InterfaceDesigner user="controls-test" />);
  fireEvent.click(screen.getByRole("tab", { name: "Component của tôi (1)" }));
  const card = screen.getByRole("article", { name: "Component Mẫu cũ" });
  expect(within(card).getByText("2 widget")).toBeTruthy();
});

it("refuses to save an empty component", async () => {
  render(<InterfaceDesigner user="empty-test" />);
  fireEvent.click(screen.getByRole("tab", { name: "Component của tôi (0)" }));
  fireEvent.click(screen.getByRole("button", { name: "Tạo component" }));
  fireEvent.click(screen.getByRole("button", { name: "Lưu component" }));
  await screen.findByText("Component cần ít nhất một widget.");
  expect(localStorage.getItem("orbit:interfaces:v2:empty-test")).toBeNull();
});

function openNewComponent(user: string) {
  render(<InterfaceDesigner user={user} />);
  fireEvent.click(screen.getByRole("tab", { name: /^Component của tôi/ }));
  fireEvent.click(screen.getByRole("button", { name: "Tạo component" }));
}
function saveComponent(user: string): DesignerConfig {
  fireEvent.click(screen.getByRole("button", { name: "Lưu component" }));
  return JSON.parse(localStorage.getItem(`orbit:interfaces:v2:${user}`)!)
    .items[0].config;
}

it("saves a component made of several widgets", () => {
  openNewComponent("several");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Thêm Danh sách lựa chọn" }),
  );
  expect(screen.getAllByRole("button", { name: /^Cấu hình / })).toHaveLength(2);
  fireEvent.click(
    screen.getByRole("button", { name: "Cấu hình Ô nhập văn bản" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Nhân bản Ô nhập văn bản" }),
  );
  const config = saveComponent("several");
  expect(config.columns).toBe(12);
  expect(config.fields.map((field) => field.kind)).toEqual([
    "Input",
    "Input",
    "Select",
  ]);
});

it("resizes width and height independently and undoes each change", () => {
  openNewComponent("resize");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  const handle = () =>
    screen.getByRole("button", { name: "Đổi kích thước Ô nhập văn bản" });
  fireEvent.keyDown(handle(), { key: "ArrowRight" });
  let field = saveComponent("resize").fields[0] as DesignerField;
  expect(field.columnSpan).toBe(7);
  expect(field.height).toBeUndefined();
  fireEvent.keyDown(handle(), { key: "ArrowDown" });
  field = saveComponent("resize").fields[0] as DesignerField;
  expect(field.columnSpan).toBe(7);
  expect(field.height).toBe(40);
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  field = saveComponent("resize").fields[0] as DesignerField;
  expect(field.height).toBeUndefined();
  expect(field.columnSpan).toBe(7);
});

it("keeps widget widths between 2 and 12 columns", () => {
  openNewComponent("limits");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  const press = (key: string) => {
    for (let i = 0; i < 12; i++)
      fireEvent.keyDown(
        screen.getByRole("button", { name: "Đổi kích thước Ô nhập văn bản" }),
        { key },
      );
  };
  press("ArrowLeft");
  expect(saveComponent("limits").fields[0].columnSpan).toBe(2);
  press("ArrowRight");
  expect(saveComponent("limits").fields[0].columnSpan).toBe(12);
});

it("sets an exact widget height and returns to automatic", () => {
  openNewComponent("height");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.change(screen.getByLabelText("Chiều cao widget (px)"), {
    target: { value: "120" },
  });
  expect((saveComponent("height").fields[0] as DesignerField).height).toBe(120);
  fireEvent.click(screen.getByRole("button", { name: "Chiều cao tự động" }));
  expect(
    (saveComponent("height").fields[0] as DesignerField).height,
  ).toBeUndefined();
});

it("validates required fields inside a component block", async () => {
  const { container } = render(
    <Renderer
      config={{
        ...emptyConfig,
        fields: [
          {
            id: "customer-block",
            kind: "Block",
            title: "Khách hàng",
            fullWidth: true,
            fields: [{ ...makeField("Input"), required: true }],
          },
        ],
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra biểu mẫu" }));
  await screen.findByText("Vui lòng kiểm tra các trường bắt buộc.");
  fireEvent.change(container.querySelector("input")!, {
    target: { value: "Khách hàng A" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Kiểm tra biểu mẫu" }));
  await screen.findByText(
    "Dữ liệu hợp lệ. Đây là bản xem trước, dữ liệu chưa được gửi lên máy chủ.",
  );
});

const customerComponent = (): DesignerConfig => ({
  ...emptyConfig,
  title: "Khách hàng",
  columns: 12,
  fields: [
    { ...makeField("Input"), columnSpan: 8, height: 60 },
    { ...makeField("Select"), columnSpan: 4 },
  ],
});
function openInterface(user: string, config: Partial<DesignerConfig> = {}) {
  localStorage.setItem(
    `orbit:interfaces:v2:${user}`,
    JSON.stringify({
      version: 2,
      items: [
        newItem("interface", { ...emptyConfig, title: "Phiếu", ...config }),
        newItem("component", customerComponent()),
      ],
    }),
  );
  const view = render(<InterfaceDesigner user={user} />);
  fireEvent.click(screen.getByRole("button", { name: "Thiết kế" }));
  return view;
}
function saveInterface(user: string): DesignerConfig {
  fireEvent.click(screen.getByRole("button", { name: "Lưu cấu hình" }));
  return JSON.parse(
    localStorage.getItem(`orbit:interfaces:v2:${user}`)!,
  ).items.find((item: { kind: string }) => item.kind === "interface").config;
}
const addCustomer = () =>
  fireEvent.click(
    screen.getByRole("button", { name: "Thêm component Khách hàng" }),
  );
const blocks = () =>
  screen.queryAllByRole("button", { name: /^Cấu hình khối Khách hàng/ });

it("adds a component twice as whole, independent blocks", () => {
  openInterface("blocks");
  addCustomer();
  addCustomer();
  expect(blocks()).toHaveLength(2);
  const config = saveInterface("blocks");
  expect(config.fields.map((item) => item.kind)).toEqual(["Block", "Block"]);
  expect(
    new Set(allFields(config).map((field) => (field as InputField).name)).size,
  ).toBe(4);
});

it("removes, restores and duplicates a whole block", () => {
  openInterface("block-actions");
  addCustomer();
  fireEvent.click(screen.getByRole("button", { name: "Xóa khối Khách hàng" }));
  expect(blocks()).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  expect(blocks()).toHaveLength(1);
  fireEvent.click(blocks()[0]);
  fireEvent.click(
    screen.getByRole("button", { name: "Nhân bản khối Khách hàng" }),
  );
  expect(blocks()).toHaveLength(2);
  const config = saveInterface("block-actions");
  expect(
    new Set(allFields(config).map((field) => (field as InputField).name)).size,
  ).toBe(4);
});

it("resizes a selected block by interface columns", () => {
  openInterface("block-width");
  addCustomer();
  fireEvent.keyDown(
    screen.getByRole("button", { name: "Kéo giãn khối Khách hàng" }),
    { key: "ArrowLeft" },
  );
  expect(saveInterface("block-width").fields[0]).toMatchObject({
    fullWidth: false,
    columnSpan: 1,
  });
  fireEvent.click(screen.getByRole("switch", { name: "Chiếm toàn bộ hàng" }));
  expect(saveInterface("block-width").fields[0].fullWidth).toBe(true);
});

it("refuses a block that would exceed 100 widgets", async () => {
  openInterface("block-limit", {
    fields: Array.from({ length: 99 }, () => makeField("Switch")),
  });
  addCustomer();
  await screen.findByText("Mỗi giao diện tối đa 100 trường.");
  expect(blocks()).toHaveLength(0);
}, 60000);

it("counts widgets inside blocks before adding another widget", async () => {
  openInterface("nested-limit", {
    fields: [
      {
        id: "full-block",
        kind: "Block",
        title: "Đầy",
        fullWidth: true,
        fields: Array.from({ length: 100 }, () => makeField("Switch")),
      },
    ],
  });
  fireEvent.click(screen.getByRole("button", { name: "Thêm Công tắc" }));
  await screen.findByText("Mỗi biểu mẫu tối đa 100 widget.");
  expect(saveInterface("nested-limit").fields).toHaveLength(1);
});

const importJson = (container: HTMLElement, config: DesignerConfig) =>
  fireEvent.change(container.querySelector('input[type="file"]')!, {
    target: {
      files: [new File([JSON.stringify(config)], "config.json")],
    },
  });

it("imports a component file into an interface as one block", async () => {
  const { container } = openInterface("import-interface");
  importJson(container, customerComponent());
  await waitFor(() => expect(blocks()).toHaveLength(1));
  const config = saveInterface("import-interface");
  expect(config.columns).toBe(2);
  expect(allFields(config)[0]).toMatchObject({ columnSpan: 8, height: 60 });
});

it("imports an interface file into a component as loose widgets", async () => {
  openNewComponent("import-component");
  importJson(document.body, {
    ...emptyConfig,
    title: "Phiếu",
    fields: [toBlock(customerComponent()), makeField("Rate")],
  });
  await screen.findByRole("button", { name: "Cấu hình Đánh giá" });
  const config = saveComponent("import-component");
  expect(config.columns).toBe(12);
  expect(config.fields.map((field) => field.kind)).toEqual([
    "Input",
    "Select",
    "Rate",
  ]);
});

it("shows a block name on the form as literal text", () => {
  const block = toBlock(customerComponent());
  const view = render(
    <Renderer
      config={{
        ...emptyConfig,
        fields: [{ ...block, title: "{{1 + 1}} Khách" }],
      }}
    />,
  );
  expect(screen.getByRole("heading", { name: "{{1 + 1}} Khách" })).toBeTruthy();
  view.unmount();
  render(
    <Renderer
      config={{ ...emptyConfig, fields: [{ ...block, title: " " }] }}
    />,
  );
  expect(screen.queryByRole("heading")).toBeNull();
});

it("previews an old one-widget component at the width it opens with", async () => {
  localStorage.setItem(
    "orbit:interfaces:v2:old-preview",
    JSON.stringify({
      version: 2,
      items: [
        newItem("component", {
          ...emptyConfig,
          title: "Cũ",
          fields: [makeField("Input")],
        }),
      ],
    }),
  );
  render(<InterfaceDesigner user="old-preview" />);
  fireEvent.click(screen.getByRole("tab", { name: /^Component của tôi/ }));
  fireEvent.click(screen.getByRole("button", { name: "Xem trước" }));
  const dialog = await screen.findByRole("dialog");
  const cell = dialog.querySelector<HTMLElement>(".interface-form-cell")!;
  expect(cell.style.gridColumn).toBe("1 / -1");
});

it("calls the parts of a component widgets", async () => {
  openNewComponent("wording");
  expect(screen.getByText("Kéo widget vào đây để bắt đầu")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.click(screen.getByRole("button", { name: "Xóa tất cả" }));
  await screen.findByText("Xóa tất cả widget?");
});

it("opens while developing, where React runs every effect twice", async () => {
  render(
    <StrictMode>
      <InterfaceDesigner user="strict" />
    </StrictMode>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Tạo giao diện" }));
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  await screen.findByText("Kéo widget hoặc component vào đây để bắt đầu");
});

const names = () =>
  screen
    .queryAllByRole("button", { name: /^Cấu hình / })
    .map((element) => element.getAttribute("aria-label")!.slice(9));

it("edits the design with the keyboard, but only on the canvas", () => {
  openInterface("keys");
  for (const name of ["Ô nhập văn bản", "Ô nhập số"])
    fireEvent.click(screen.getByRole("button", { name: `Thêm ${name}` }));
  const press = (key: string, more = {}) =>
    fireEvent.keyDown(
      screen.queryByRole("button", { name: "Cấu hình Ô nhập số" }) ??
        document.activeElement!,
      { key, ...more },
    );
  press("ArrowUp", { altKey: true });
  expect(names()).toEqual(["Ô nhập số", "Ô nhập văn bản"]);
  press("ArrowDown", { altKey: true });
  press("d", { ctrlKey: true });
  expect(names()).toEqual([
    "Ô nhập văn bản",
    "Ô nhập số",
    "Ô nhập số (bản sao)",
  ]);
  press("Delete");
  expect(names()).toEqual(["Ô nhập văn bản", "Ô nhập số"]);
  press("Delete");
  expect(names()).toEqual(["Ô nhập văn bản"]);
  // The focus moved to the canvas, so undo still works.
  press("z", { ctrlKey: true });
  expect(names()).toEqual(["Ô nhập văn bản", "Ô nhập số"]);
  press("y", { ctrlKey: true });
  expect(names()).toEqual(["Ô nhập văn bản"]);
  fireEvent.click(
    screen.getByRole("button", { name: "Cấu hình Ô nhập văn bản" }),
  );
  fireEvent.keyDown(screen.getByLabelText("Nhãn hiển thị"), {
    key: "Backspace",
  });
  expect(names()).toEqual(["Ô nhập văn bản"]);
});

const pressFocused = (key: string, more = {}) =>
  fireEvent.keyDown(document.activeElement!, { key, ...more });
const focusOn = (name: string) =>
  act(() => screen.getByRole("button", { name }).focus());

it("applies shortcuts to the widget that has the focus", () => {
  openInterface("focus");
  for (const name of ["Ô nhập văn bản", "Ô nhập số"])
    fireEvent.click(screen.getByRole("button", { name: `Thêm ${name}` }));
  focusOn("Cấu hình Ô nhập văn bản");
  expect(screen.getByLabelText<HTMLInputElement>("Nhãn hiển thị").value).toBe(
    "Ô nhập văn bản",
  );
  pressFocused("Delete");
  expect(names()).toEqual(["Ô nhập số"]);
});

it("does not delete a widget from controls that belong to the whole page", () => {
  openInterface("page-controls");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập số" }));
  for (const name of ["Kéo giãn giao diện", "Xóa tất cả"]) {
    focusOn(name);
    pressFocused("Delete");
    pressFocused("Backspace");
    expect(names()).toEqual(["Ô nhập số"]);
  }
  pressFocused("z", { ctrlKey: true });
  expect(names()).toEqual([]);
});

it("keeps shortcuts working after undoing away the focused widget", () => {
  openInterface("undo-focus");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập số" }));
  focusOn("Cấu hình Ô nhập số");
  pressFocused("z", { ctrlKey: true });
  expect(names()).toEqual([]);
  pressFocused("y", { ctrlKey: true });
  expect(names()).toEqual(["Ô nhập số"]);
});

it("shows the structure and selects from it", async () => {
  openInterface("outline");
  for (const name of ["Ô nhập văn bản", "Ô nhập số"])
    fireEvent.click(screen.getByRole("button", { name: `Thêm ${name}` }));
  fireEvent.click(screen.getByRole("button", { name: "Cấu trúc trang" }));
  const entries = [
    ...document.querySelectorAll("[data-designer-outline-node-id]"),
  ];
  expect(entries.map((element) => element.textContent)).toEqual([
    "PhiếuÔ nhập văn bảnÔ nhập số",
    "Ô nhập văn bản",
    "Ô nhập số",
  ]);
  fireEvent.click(entries[1]);
  await waitFor(() =>
    expect(screen.getByLabelText<HTMLInputElement>("Nhãn hiển thị").value).toBe(
      "Ô nhập văn bản",
    ),
  );
});

// jsdom has no layout to drag in, so these do what Designable does on a drop.
const nodeOf = (element: Element, attribute: string) =>
  TreeNode.findById(
    element.closest(`[${attribute}]`)!.getAttribute(attribute)!,
  )!;
const canvasNode = (name: string) =>
  nodeOf(
    screen.getByRole("button", { name: `Cấu hình ${name}` }),
    "data-designer-node-id",
  );
function dropBefore(name: string, source: string) {
  const dragged = nodeOf(
    screen.getByRole("button", { name: `Kéo ${source}` }),
    "data-designer-source-id",
  );
  act(() => {
    const target = canvasNode(name);
    const dropped = target.insertBefore(
      ...TreeNode.filterDroppable(
        TreeNode.filterDraggable([dragged]),
        target.parent!,
      ),
    );
    target.operation!.selection.batchSafeSelect(dropped);
  });
}

it("drops widgets and components where they are released and selects them", () => {
  openInterface("drop");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  dropBefore("Ô nhập văn bản", "Ô nhập số");
  expect(names()).toEqual(["Ô nhập số", "Ô nhập văn bản"]);
  expect(screen.getByLabelText<HTMLInputElement>("Nhãn hiển thị").value).toBe(
    "Ô nhập số",
  );
  dropBefore("Ô nhập văn bản", "component Khách hàng");
  expect(names()).toEqual(["Ô nhập số", "khối Khách hàng", "Ô nhập văn bản"]);
  expect(screen.getByLabelText("Tên khối (hiện trên biểu mẫu)")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  fireEvent.click(screen.getByRole("button", { name: "Hoàn tác" }));
  expect(names()).toEqual(["Ô nhập văn bản"]);
  fireEvent.click(screen.getByRole("button", { name: "Làm lại" }));
  expect(names()).toEqual(["Ô nhập số", "Ô nhập văn bản"]);
  expect(saveInterface("drop").fields).toHaveLength(2);
});

it("puts the tree back when a dropped component does not fit", async () => {
  openInterface("drop-limit", {
    fields: Array.from({ length: 99 }, (_, index) => ({
      ...makeField("Switch"),
      title: `Công tắc ${index}`,
    })),
  });
  dropBefore("Công tắc 0", "component Khách hàng");
  await screen.findByText("Mỗi giao diện tối đa 100 trường.");
  expect(blocks()).toHaveLength(0);
  expect(canvasNode("Công tắc 0").parent!.children).toHaveLength(99);
}, 60000);

it("selects the copy made with the button on the selection frame", () => {
  openInterface("frame-copy");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  act(() => TreeNode.clone([canvasNode("Ô nhập văn bản")]));
  expect(names()).toEqual(["Ô nhập văn bản", "Ô nhập văn bản (bản sao)"]);
  expect(screen.getByLabelText<HTMLInputElement>("Nhãn hiển thị").value).toBe(
    "Ô nhập văn bản (bản sao)",
  );
});

it("keeps shortcuts working after a drop and after the frame's copy button", () => {
  openInterface("drop-focus");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  focusOn("Kéo Ô nhập số");
  dropBefore("Ô nhập văn bản", "Ô nhập số");
  pressFocused("Delete");
  expect(names()).toEqual(["Ô nhập văn bản"]);
  act(() => (document.activeElement as HTMLElement).blur());
  act(() => TreeNode.clone([canvasNode("Ô nhập văn bản")]));
  pressFocused("z", { ctrlKey: true });
  expect(names()).toEqual(["Ô nhập văn bản"]);
});

// Designable ignores a drag in the first 10 ms, and measures it in pixels.
async function startDrag(element: Element) {
  fireEvent.mouseDown(element, { clientX: 10, clientY: 10 });
  await new Promise((resolve) => setTimeout(resolve, 20));
  for (const clientX of [40, 60, 80])
    fireEvent.mouseMove(document.body, { clientX, clientY: 60 });
}
const rectangle = () => document.querySelector(".dn-aux-free-selection");
const isMoving = (name: string) =>
  canvasNode(name).operation!.moveHelper.hasDragNodes;

it("only starts a drag on something that can be moved", async () => {
  openInterface("text-drag");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập số" }));
  for (const element of [
    screen.getByLabelText("Nhãn hiển thị"),
    document.querySelector(".interface-canvas")!,
  ]) {
    await startDrag(element);
    expect(rectangle()).toBeNull();
    fireEvent.mouseUp(document.body);
  }
  const card = screen.getByRole("button", { name: "Cấu hình Ô nhập số" });
  await startDrag(card);
  expect(isMoving("Ô nhập số")).toBe(true);
  fireEvent.mouseUp(document.body);
  expect(isMoving("Ô nhập số")).toBe(false);
  await startDrag(screen.getByRole("button", { name: "Kéo Nhãn" }));
  expect(isMoving("Ô nhập số")).toBe(true);
  fireEvent.mouseUp(document.body);
});

it("ends a drag completely with Escape", async () => {
  openInterface("escape-drag");
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập số" }));
  await startDrag(screen.getByRole("button", { name: "Cấu hình Ô nhập số" }));
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(isMoving("Ô nhập số")).toBe(false);
  fireEvent.mouseMove(document.body, { clientX: 120, clientY: 90 });
  expect(rectangle()).toBeNull();
  expect(document.documentElement.style.cursor).toBe("");
  fireEvent.mouseUp(document.body);
  expect(names()).toEqual(["Ô nhập số"]);
});

it("starts a home page from the template under a free name", () => {
  render(<InterfaceDesigner user="home" />);
  const start = () =>
    fireEvent.click(
      screen.getByRole("button", { name: "Tạo từ mẫu trang chủ" }),
    );
  const title = () =>
    screen.getByLabelText<HTMLInputElement>("Tên biểu mẫu").value;
  start();
  expect(title()).toBe("Trang chủ");
  expect(
    screen.getByRole("button", { name: "Cấu hình khối Câu hỏi thường gặp" }),
  ).toBeTruthy();
  saveInterface("home");
  fireEvent.click(screen.getByRole("button", { name: "Danh sách" }));
  start();
  expect(title()).toBe("Trang chủ 2");
  saveInterface("home");
  fireEvent.click(screen.getByRole("button", { name: "Danh sách" }));
  expect(screen.getAllByRole("article")).toHaveLength(2);
  fireEvent.click(screen.getByRole("tab", { name: /^Component của tôi/ }));
  expect(
    screen.queryByRole("button", { name: "Tạo từ mẫu trang chủ" }),
  ).toBeNull();
});
