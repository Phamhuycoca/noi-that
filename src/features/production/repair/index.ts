import { defineFeature, workflow } from "../../../shared/feature.ts";
export default defineFeature(
  3,
  "repair",
  "Bảo trì máy",
  "machine! date owner amount due",
  workflow,
);
