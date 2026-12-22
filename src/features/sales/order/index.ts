import { defineFeature, doc } from "../../../shared/feature.ts";
export default defineFeature(
  0,
  "order",
  "Đơn hàng",
  doc + " contract",
  "Chờ sản xuất|Đang sản xuất|Đang giao|Hoàn tất|Đã hủy",
  ["job", "income", "delivery"],
);
