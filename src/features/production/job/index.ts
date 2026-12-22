import { defineFeature, workflow } from "../../../shared/feature.ts";
export default defineFeature(
  3,
  "job",
  "Lệnh sản xuất",
  "order project product qty! owner team start due progress link",
  workflow,
  ["task", "qc"],
);
