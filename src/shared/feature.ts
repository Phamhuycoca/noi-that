export type Schema = {
  key: string;
  next: string[];
  title: string;
  group: number;
  fields: string[];
  required: string[];
  statuses: string[];
};

export const workflow = "Chờ xử lý|Đang làm|Hoàn tất|Đã hủy";
export function defineFeature(
  group: number,
  key: string,
  title: string,
  fields: string,
  statuses = "",
  next: string[] = [],
): Schema {
  const list = (
    "name! " +
    fields +
    (statuses ? " status!" : "") +
    " note"
  ).split(" ");
  return {
    key,
    next,
    title,
    group,
    fields: list.map((f) => f.replace("!", "")),
    required: list.filter((f) => f.endsWith("!")).map((f) => f.slice(0, -1)),
    statuses: statuses ? statuses.split("|") : [],
  };
}
export const doc =
  "customer! project date! due items! discount vat extra owner link version";
export const move =
  "warehouse! material! qty! date! price project purchase owner";
