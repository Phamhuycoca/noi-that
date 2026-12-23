import { schema } from "../model";
import { reports } from "../reports";

const sections = [
  "sales",
  "products",
  "engineering",
  "production",
  "inventory",
  "purchasing",
  "delivery",
  "finance",
  "hr",
  "system",
];

export const screens = Object.entries({
  ...schema,
  ...reports,
  interfaceDesigner: { group: 9 },
}).map(([key, feature]) => {
  const slug = key.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
  return {
    key,
    group: feature.group,
    path: "/admin/" + sections[feature.group] + "/" + slug,
  };
});

export function pathFor(key: string, id?: string) {
  const path = screens.find((screen) => screen.key === key)?.path ?? "/admin";
  return id ? path + "?id=" + encodeURIComponent(id) : path;
}
