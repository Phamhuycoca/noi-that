import { defineFeature } from "../../../shared/feature.ts";
export default defineFeature(
  0,
  "customer",
  "Khách hàng",
  "phone address category email owner due",
  "Tiềm năng|Đang tư vấn|Đã mua|Ngừng liên hệ",
  ["survey", "project", "quote"],
);
