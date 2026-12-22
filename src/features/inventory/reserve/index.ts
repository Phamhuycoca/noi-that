import { defineFeature, move } from "../../../shared/feature.ts";
export default defineFeature(
  4,
  "reserve",
  "Giữ vật tư",
  move + " due",
  "Đã giữ|Đã giải phóng",
);
