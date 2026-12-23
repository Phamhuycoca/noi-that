import type { ContentKind, ContentMap } from "./content";
import {
  makeContent,
  newId,
  type ContentField,
  type DesignerBlock,
  type DesignerConfig,
} from "./model";

type Placement = { span?: number; height?: number };
function widget<K extends ContentKind>(
  kind: K,
  content: Partial<ContentMap[K]>,
  { span, height }: Placement = {},
): ContentField {
  const made = makeContent(kind);
  return {
    ...made,
    content: { ...made.content, ...content },
    fullWidth: !span,
    ...(span ? { columnSpan: span } : {}),
    ...(height ? { height } : {}),
  } as ContentField;
}
const block = (
  title: string,
  columnSpan: number,
  fields: ContentField[],
): DesignerBlock => ({
  id: newId(),
  kind: "Block",
  title,
  fullWidth: false,
  columnSpan,
  fields,
});

// Only the workshop knows what belongs in [brackets]; they are listed before
// publishing, so nothing here may claim a fact about it without them.
export const homeTemplate = (): DesignerConfig => ({
  version: 1,
  title: "Trang chủ",
  columns: 3,
  fields: [
    widget("Heading", { text: "[Tên xưởng]", level: 3 }, { span: 2 }),
    widget("LinkButton", { text: "Gọi tư vấn", align: "right" }, { span: 1 }),
    widget("Heading", {
      text: "Nội thất gỗ làm theo số đo ngôi nhà bạn",
      level: 1,
    }),
    widget("Paragraph", {
      text: "Tủ bếp, tủ áo, giường và bàn ghế được thiết kế theo không gian và cách sinh hoạt của gia đình bạn.",
    }),
    widget(
      "Gallery",
      {
        images: [1, 2, 3].map((number) => ({
          image: "",
          alt: `[Ảnh công trình ${number}]`,
        })),
      },
      { height: 420 },
    ),
    widget(
      "Metric",
      { label: "Công trình đã làm", value: "[Số công trình]" },
      { span: 1 },
    ),
    widget(
      "Metric",
      { label: "Kinh nghiệm", value: "[Số năm]", unit: "năm" },
      { span: 1 },
    ),
    widget(
      "Metric",
      { label: "Bảo hành", value: "[Số tháng]", unit: "tháng" },
      { span: 1 },
    ),
    widget("Line", {}),
    widget("Heading", { text: "Sản phẩm nổi bật" }),
    ...[
      ["Tủ bếp", "Tận dụng từng góc bếp, dễ lau chùi."],
      ["Tủ quần áo", "Chia ngăn theo đồ đạc của bạn."],
      ["Giường ngủ", "Có thể thêm ngăn kéo để đồ."],
    ].map(([name, text]) =>
      widget("Product", { name, text, price: "Liên hệ" }, { span: 1 }),
    ),
    widget("Line", {}),
    widget("Heading", { text: "Quy trình làm việc" }),
    widget("Process", {
      steps: [
        { title: "Khảo sát", text: "Đo đạc và nghe nhu cầu" },
        { title: "Thiết kế", text: "Chốt bản vẽ và báo giá" },
        { title: "Sản xuất", text: "Gia công tại xưởng" },
        { title: "Lắp đặt", text: "Lắp và bàn giao tại nhà" },
        { title: "Bảo hành", text: "Hỗ trợ sau bàn giao" },
      ],
    }),
    widget("Line", {}),
    block("Chất liệu", 1, [
      widget("Paragraph", {
        text: "Bạn được xem mẫu gỗ và màu hoàn thiện trước khi chốt.",
      }),
      widget("Tags", {
        items: ["[Loại gỗ 1]", "[Loại gỗ 2]", "[Loại gỗ 3]"],
        color: "gold",
      }),
    ]),
    block("Câu hỏi thường gặp", 2, [
      widget("Faq", {
        items: [
          {
            question: "Làm một bộ tủ bếp mất bao lâu?",
            answer: "Thường khoảng [số ngày] ngày kể từ khi chốt bản vẽ.",
          },
          {
            question: "Chi phí được tính thế nào?",
            answer:
              "Theo kích thước, loại gỗ và phụ kiện. Bạn nhận báo giá trước khi sản xuất.",
          },
          {
            question: "Có khảo sát tận nơi không?",
            answer: "[Khu vực và chi phí khảo sát]",
          },
        ],
      }),
    ]),
    widget("Line", {}),
    widget("Heading", { text: "Liên hệ" }),
    widget(
      "Specs",
      {
        items: [
          { label: "Địa chỉ", value: "[Địa chỉ]" },
          { label: "Điện thoại", value: "[Số điện thoại]" },
          { label: "Giờ mở cửa", value: "[Giờ mở cửa]" },
        ],
      },
      { span: 2 },
    ),
    widget("LinkButton", { text: "Gọi ngay", align: "center" }, { span: 1 }),
  ],
});
