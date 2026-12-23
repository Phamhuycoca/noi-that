import { describe, expect, it } from "vitest";
import {
  contentKinds,
  defaultContent,
  safeLink,
  type ContentKind,
} from "./content";
import {
  allFields,
  emptyConfig,
  fieldLabel,
  imageIds,
  isContent,
  makeContent,
  makeField,
  parseConfig,
  type ContentField,
} from "./model";
import { copyFields, instantiate, toBlock } from "./library";

const image = "0123456789abcdef0123456789abcdef";
const kinds = Object.keys(contentKinds) as ContentKind[];
const parse = (field: unknown) =>
  parseConfig(JSON.parse(JSON.stringify({ ...emptyConfig, fields: [field] })));
const withContent = (kind: ContentKind, content: object) => ({
  ...makeContent(kind),
  content: { ...defaultContent(kind), ...content },
});

describe("content widgets", () => {
  it("offers the fourteen agreed widgets", () => {
    expect(Object.values(contentKinds)).toEqual([
      "Tiêu đề",
      "Đoạn văn",
      "Thông báo",
      "Nhãn",
      "Ảnh",
      "Băng ảnh trượt",
      "Thẻ sản phẩm",
      "Bảng",
      "Bảng thông số",
      "Số liệu",
      "Các bước",
      "Hỏi đáp thu gọn",
      "Nút",
      "Đường kẻ",
    ]);
  });
  it.each(kinds)(
    "round-trips a %s with a size and drops unknown keys",
    (kind) => {
      const field = { ...makeContent(kind), columnSpan: 6, height: 300 };
      expect(parse(field).fields).toEqual([field]);
      expect(
        parse({ ...field, content: { ...field.content, html: "<b>x</b>" } })
          .fields,
      ).toEqual([field]);
    },
  );
  it.each([
    ["Heading", { text: "x".repeat(201) }],
    ["Heading", { level: 4 }],
    ["Heading", { align: "justify" }],
    ["Paragraph", { text: "x".repeat(5001) }],
    ["Notice", { tone: "danger" }],
    ["Tags", { items: [1] }],
    ["Tags", { color: "url(x)" }],
    ["Picture", { image: "https://example.com/a.png" }],
    ["Picture", { image: "../state" }],
    ["Gallery", { images: Array(11).fill({ image, alt: "" }) }],
    ["Product", { link: "javascript:alert(1)" }],
    ["DataTable", { columns: Array(9).fill("a"), rows: [] }],
    ["DataTable", { columns: ["a"], rows: Array(51).fill(["b"]) }],
    ["DataTable", { columns: ["a", "b"], rows: [["only one"]] }],
    ["Specs", { items: Array(31).fill({ label: "a", value: "b" }) }],
    ["Process", { steps: Array(11).fill({ title: "a", text: "" }) }],
    ["Process", { steps: [{ title: "a", text: "" }], current: 1 }],
    ["Faq", { items: Array(21).fill({ question: "a", answer: "b" }) }],
    ["LinkButton", { link: "data:text/html,x" }],
  ] as [ContentKind, object][])("rejects %s with %j", (kind, content) => {
    expect(() => parse(withContent(kind, content))).toThrow();
  });
  it("accepts only web, phone and mail links", () => {
    for (const link of [
      "",
      "https://example.com/a?b=1",
      "http://192.168.1.5:4173/p/x",
      "tel:0901234567",
      "mailto:a@example.com",
    ])
      expect(safeLink(link), link).toBe(true);
    for (const link of [
      "javascript:alert(1)",
      " javascript:alert(1)",
      "java\nscript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,x",
      "//example.com",
      "/admin",
      "example.com",
      "https://",
    ])
      expect(safeLink(link), link).toBe(false);
  });
  it("counts content widgets toward the limit of 100", () => {
    const fields = Array.from({ length: 101 }, () => makeContent("Line"));
    expect(() => parseConfig({ ...emptyConfig, fields })).toThrow();
    expect(
      allFields(parseConfig({ ...emptyConfig, fields: fields.slice(1) })),
    ).toHaveLength(100);
  });
  it("rejects a content widget without content and a control with a content kind", () => {
    const { id, kind, fullWidth } = makeContent("Heading");
    expect(() => parse({ id, kind, fullWidth })).toThrow();
    expect(() => parse({ ...makeField("Input"), kind: "Heading" })).toThrow();
  });
  it("copies content deeply inside blocks", () => {
    const table = makeContent("DataTable");
    const block = toBlock({
      ...emptyConfig,
      columns: 12,
      fields: [table, makeField("Input")],
    });
    const [copy] = copyFields({ ...emptyConfig, fields: [block] });
    const read = (item: typeof copy) =>
      (allFields({ ...emptyConfig, fields: [item] })[0] as ContentField)
        .content as { rows: string[][] };
    read(copy).rows[0][0] = "Khác";
    expect(read(block).rows[0][0]).not.toBe("Khác");
    expect(allFields({ ...emptyConfig, fields: [copy] })[0].id).not.toBe(
      allFields({ ...emptyConfig, fields: [block] })[0].id,
    );
  });
  it("keeps the usual width of a single content widget", () => {
    const [heading] = instantiate({
      ...emptyConfig,
      columns: 12,
      fields: [makeContent("Heading")],
    });
    const [picture] = instantiate({
      ...emptyConfig,
      columns: 12,
      fields: [makeContent("Picture")],
    });
    expect(heading.fullWidth).toBe(true);
    expect(picture.fullWidth).toBe(false);
  });
  it("labels widgets by their first text and lists every image once", () => {
    expect(
      fieldLabel(withContent("Heading", { text: "Tủ bếp" }) as ContentField),
    ).toBe("Tủ bếp");
    expect(
      fieldLabel(withContent("Heading", { text: " " }) as ContentField),
    ).toBe("Tiêu đề");
    expect(fieldLabel(makeContent("Picture"))).toBe("Ảnh");
    const other = "f".repeat(32);
    expect(
      imageIds({
        ...emptyConfig,
        fields: [
          withContent("Picture", { image }) as ContentField,
          withContent("Gallery", {
            images: [
              { image, alt: "" },
              { image: other, alt: "" },
              { image: "", alt: "" },
            ],
          }) as ContentField,
        ],
      }),
    ).toEqual([image, other]);
    expect(isContent(makeField("Input"))).toBe(false);
  });
});
