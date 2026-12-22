import { defineFeature } from "../../../shared/feature.ts";
export default defineFeature(
  8,
  "staff",
  "Nhân viên",
  "phone address team position rate date link",
  "Đang làm|Nghỉ phép|Đã nghỉ",
  ["time", "pay"],
);
