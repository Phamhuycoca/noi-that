// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import InterfaceDesigner from "./index";
import { Renderer } from "./Renderer";
import {
  components,
  emptyConfig,
  makeField,
  type ComponentKind,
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

it("configures one Ant Design control per preset and preserves old grouped templates as interfaces", () => {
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
  expect(
    screen.getByRole("article", { name: "Giao diện Mẫu cũ" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "Component của tôi (0)" }));
  fireEvent.click(screen.getByRole("button", { name: "Tạo component" }));
  fireEvent.click(screen.getByRole("button", { name: "Thêm Ô nhập văn bản" }));
  fireEvent.click(
    screen.getByRole("button", { name: "Thêm Danh sách lựa chọn" }),
  );
  fireEvent.change(screen.getByLabelText("Lựa chọn (mỗi dòng một giá trị)"), {
    target: { value: "Gỗ sồi\nGỗ óc chó" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Lưu component" }));
  const saved = JSON.parse(
    localStorage.getItem("orbit:interfaces:v2:controls-test")!,
  );
  const preset = saved.items.find(
    (item: { kind: string }) => item.kind === "component",
  );
  expect(preset.config.fields).toHaveLength(1);
  expect(preset.config.fields[0]).toMatchObject({
    kind: "Select",
    options: ["Gỗ sồi", "Gỗ óc chó"],
  });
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
