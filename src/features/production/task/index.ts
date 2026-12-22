import { defineFeature, workflow } from "../../../shared/feature.ts";
export default defineFeature(
  3,
  "task",
  "Công việc & tiến độ",
  "job! team owner start due progress qty defects",
  workflow,
);
