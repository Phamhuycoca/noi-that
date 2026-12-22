import { defineFeature, workflow } from "../../../shared/feature.ts";
export default defineFeature(
  6,
  "install",
  "Lắp đặt",
  "order! address team owner due link",
  workflow,
  ["accept"],
);
