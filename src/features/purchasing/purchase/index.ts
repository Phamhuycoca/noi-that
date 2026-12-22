import { defineFeature } from "../../../shared/feature.ts";
export default defineFeature(
  5,
  "purchase",
  "Đơn mua hàng",
  "supplier! material! qty! price! date! due",
  "Đã đặt|Đang giao|Đã nhận|Đã hủy",
  ["in", "expense", "return"],
);
