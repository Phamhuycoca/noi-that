import { defineFeature } from "../../../shared/feature.ts";
export default defineFeature(
  6,
  "delivery",
  "Giao hàng",
  "order! address driver owner due link",
  "Chờ giao|Đang giao|Đã giao|Giao lại",
  ["install"],
);
