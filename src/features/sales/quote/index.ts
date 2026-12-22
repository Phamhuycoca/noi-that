import { defineFeature, doc } from "../../../shared/feature.ts";
export default defineFeature(
  0,
  "quote",
  "Báo giá",
  doc,
  "Bản nháp|Đã gửi|Thương lượng|Đã duyệt|Từ chối",
  ["contract", "order"],
);
