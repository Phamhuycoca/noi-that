import { defineFeature, workflow } from "../../../shared/feature.ts";
export default defineFeature(
  6,
  "warranty",
  "Bảo hành & sửa chữa",
  "order! date due owner category amount link",
  workflow,
);
