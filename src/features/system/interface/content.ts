export const contentKinds = {
  Heading: "Tiêu đề",
  Paragraph: "Đoạn văn",
  Notice: "Thông báo",
  Tags: "Nhãn",
  Picture: "Ảnh",
  Gallery: "Băng ảnh trượt",
  Product: "Thẻ sản phẩm",
  DataTable: "Bảng",
  Specs: "Bảng thông số",
  Metric: "Số liệu",
  Process: "Các bước",
  Faq: "Hỏi đáp thu gọn",
  LinkButton: "Nút",
  Line: "Đường kẻ",
} as const;
export type ContentKind = keyof typeof contentKinds;
export const aligns = ["left", "center", "right"] as const;
export type Align = (typeof aligns)[number];
export const tones = ["info", "success", "warning", "error"] as const;
export const tagColors = [
  "default",
  "blue",
  "green",
  "gold",
  "orange",
  "red",
  "purple",
] as const;
export type Shot = { image: string; alt: string };
export type ContentMap = {
  Heading: { text: string; level: 1 | 2 | 3; align: Align };
  Paragraph: { text: string; align: Align };
  Notice: { title: string; text: string; tone: (typeof tones)[number] };
  Tags: { items: string[]; color: (typeof tagColors)[number] };
  Picture: Shot & { fit: "cover" | "contain" };
  Gallery: { images: Shot[]; autoplay: boolean };
  Product: Shot & { name: string; price: string; text: string; link: string };
  DataTable: { columns: string[]; rows: string[][] };
  Specs: { items: { label: string; value: string }[] };
  Metric: { label: string; value: string; unit: string };
  Process: { steps: { title: string; text: string }[]; current: number | null };
  Faq: { items: { question: string; answer: string }[] };
  LinkButton: { text: string; link: string; primary: boolean; align: Align };
  Line: { text: string };
};
export const SHORT_TEXT = 200;
export const LONG_TEXT = 5000;
export const limits = {
  tags: 20,
  images: 10,
  columns: 8,
  rows: 50,
  specs: 30,
  steps: 10,
  faq: 20,
} as const;

const defaults: ContentMap = {
  Heading: { text: "Tiêu đề", level: 2, align: "left" },
  Paragraph: { text: "Nhập nội dung giới thiệu ở đây.", align: "left" },
  Notice: { title: "Thông báo", text: "", tone: "info" },
  Tags: { items: ["Gỗ sồi", "Gỗ óc chó"], color: "default" },
  Picture: { image: "", alt: "", fit: "cover" },
  Gallery: { images: [{ image: "", alt: "" }], autoplay: true },
  Product: {
    image: "",
    alt: "",
    name: "Tên sản phẩm",
    price: "Liên hệ",
    text: "",
    link: "",
  },
  DataTable: {
    columns: ["Hạng mục", "Đơn giá"],
    rows: [["Tủ bếp dưới", "Liên hệ"]],
  },
  Specs: {
    items: [
      { label: "Chất liệu", value: "Gỗ sồi" },
      { label: "Bảo hành", value: "24 tháng" },
    ],
  },
  Metric: { label: "Công trình đã làm", value: "100", unit: "" },
  Process: {
    steps: [
      { title: "Khảo sát", text: "" },
      { title: "Thiết kế", text: "" },
      { title: "Lắp đặt", text: "" },
    ],
    current: null,
  },
  Faq: { items: [{ question: "Câu hỏi", answer: "Câu trả lời" }] },
  LinkButton: {
    text: "Liên hệ tư vấn",
    link: "",
    primary: true,
    align: "left",
  },
  Line: { text: "" },
};
export function defaultContent<K extends ContentKind>(kind: K): ContentMap[K] {
  return structuredClone(defaults[kind]);
}
// An empty link means "no link". Anything a browser could run is refused.
export function safeLink(link: string) {
  return (
    link === "" ||
    (link.length <= 500 &&
      !/\s/.test(link) &&
      /^(https?:\/\/[^/?#]|tel:\+?\d|mailto:[^@]+@[^@]+$)/i.test(link))
  );
}
const isImage = (value: unknown) =>
  value === "" || (typeof value === "string" && /^[a-f0-9]{32}$/.test(value));

function invalid(): never {
  throw new Error("Nội dung widget không hợp lệ.");
}
function text(value: unknown, max: number = SHORT_TEXT) {
  return typeof value === "string" && value.length <= max ? value : invalid();
}
function oneOf<T>(value: unknown, allowed: readonly T[]) {
  return allowed.includes(value as T) ? (value as T) : invalid();
}
function flag(value: unknown) {
  return typeof value === "boolean" ? value : invalid();
}
function link(value: unknown) {
  return typeof value === "string" && safeLink(value) ? value : invalid();
}
function list<T>(value: unknown, max: number, read: (item: never) => T): T[] {
  return Array.isArray(value) && value.length <= max
    ? value.map((item) =>
        item === null || item === undefined ? invalid() : read(item as never),
      )
    : invalid();
}
const shot = (value: Shot): Shot => ({
  image: isImage(value.image) ? value.image : invalid(),
  alt: text(value.alt),
});
const parsers: { [K in ContentKind]: (value: ContentMap[K]) => ContentMap[K] } =
  {
    Heading: (v) => ({
      text: text(v.text),
      level: oneOf(v.level, [1, 2, 3] as const),
      align: oneOf(v.align, aligns),
    }),
    Paragraph: (v) => ({
      text: text(v.text, LONG_TEXT),
      align: oneOf(v.align, aligns),
    }),
    Notice: (v) => ({
      title: text(v.title),
      text: text(v.text, LONG_TEXT),
      tone: oneOf(v.tone, tones),
    }),
    Tags: (v) => ({
      items: list(v.items, limits.tags, (item) => text(item)),
      color: oneOf(v.color, tagColors),
    }),
    Picture: (v) => ({
      ...shot(v),
      fit: oneOf(v.fit, ["cover", "contain"] as const),
    }),
    Gallery: (v) => ({
      images: list(v.images, limits.images, shot),
      autoplay: flag(v.autoplay),
    }),
    Product: (v) => ({
      ...shot(v),
      name: text(v.name),
      price: text(v.price),
      text: text(v.text, LONG_TEXT),
      link: link(v.link),
    }),
    DataTable: (v) => {
      const columns = list(v.columns, limits.columns, (item) => text(item));
      return {
        columns: columns.length ? columns : invalid(),
        rows: list(v.rows, limits.rows, (row: string[]) =>
          Array.isArray(row) && row.length === columns.length
            ? row.map((cell) => text(cell))
            : invalid(),
        ),
      };
    },
    Specs: (v) => ({
      items: list(
        v.items,
        limits.specs,
        (item: ContentMap["Specs"]["items"][0]) => ({
          label: text(item.label),
          value: text(item.value),
        }),
      ),
    }),
    Metric: (v) => ({
      label: text(v.label),
      value: text(v.value),
      unit: text(v.unit),
    }),
    Process: (v) => {
      const steps = list(
        v.steps,
        limits.steps,
        (item: ContentMap["Process"]["steps"][0]) => ({
          title: text(item.title),
          text: text(item.text, LONG_TEXT),
        }),
      );
      return {
        steps,
        current:
          v.current === null ||
          (Number.isInteger(v.current) &&
            v.current >= 0 &&
            v.current < steps.length)
            ? v.current
            : invalid(),
      };
    },
    Faq: (v) => ({
      items: list(
        v.items,
        limits.faq,
        (item: ContentMap["Faq"]["items"][0]) => ({
          question: text(item.question),
          answer: text(item.answer, LONG_TEXT),
        }),
      ),
    }),
    LinkButton: (v) => ({
      text: text(v.text),
      link: link(v.link),
      primary: flag(v.primary),
      align: oneOf(v.align, aligns),
    }),
    Line: (v) => ({ text: text(v.text) }),
  };
export function parseContent<K extends ContentKind>(
  kind: K,
  value: unknown,
): ContentMap[K] {
  if (!value || typeof value !== "object") return invalid();
  return parsers[kind](value as ContentMap[K]);
}
export function contentLabel(kind: ContentKind, content: object) {
  const first = Object.entries(content).find(
    ([key, value]) =>
      ["text", "title", "name", "label", "alt"].includes(key) &&
      typeof value === "string" &&
      value.trim(),
  )?.[1] as string | undefined;
  return first?.trim().split("\n")[0].slice(0, 60) || contentKinds[kind];
}
export function contentImages(content: object): string[] {
  const shots = "images" in content ? (content.images as Shot[]) : [content];
  return shots
    .map((item) => (item as Partial<Shot>).image ?? "")
    .filter(Boolean);
}

// A template marks what only the author can fill in as [like this].
export const blanks = (content: object) => [
  ...new Set(JSON.stringify(content).match(/\[[\p{L}\p{N}][^[\]{}"]*\]/gu)),
];

export function missingContent({
  kind,
  content,
}: {
  [K in ContentKind]: { kind: K; content: ContentMap[K] };
}[ContentKind]) {
  if (kind === "LinkButton")
    return content.link ? "" : "chưa có link, bấm vào không có tác dụng";
  if (kind === "Picture" || kind === "Product")
    return content.image ? "" : "chưa có ảnh, khách thấy khung xám";
  if (kind === "Gallery")
    return content.images.length && content.images.every((shot) => shot.image)
      ? ""
      : "còn ảnh trống, khách thấy khung xám";
  return "";
}
