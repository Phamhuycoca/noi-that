import { defineFeature, workflow } from "../../../shared/feature.ts";
export default defineFeature(
  0,
  "project",
  "Công trình",
  "customer! address owner start due amount progress link",
  workflow,
  ["design", "quote", "diary"],
);
