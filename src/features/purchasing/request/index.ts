import { defineFeature } from "../../../shared/feature.ts";
export default defineFeature(
  5,
  "request",
  "Đề nghị mua",
  "material! qty! owner due",
  "Chờ duyệt|Đã duyệt|Từ chối",
  ["purchase"],
);
