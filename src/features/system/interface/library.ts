import {
  allFields,
  emptyConfig,
  makeField,
  parseConfig,
  type DesignerConfig,
} from "./model";

export type LibraryItem = {
  id: string;
  kind: "interface" | "component";
  config: DesignerConfig;
  updatedAt: string;
};
export type Library = { version: 2; items: LibraryItem[] };
export const emptyLibrary: Library = { version: 2, items: [] };
export function copyFields(config: DesignerConfig) {
  return allFields(config).map((field) => {
    const fresh = makeField(field.kind);
    return {
      ...field,
      id: fresh.id,
      name: fresh.name,
      options: [...field.options],
    };
  });
}
export function newItem(
  kind: LibraryItem["kind"],
  config?: DesignerConfig,
): LibraryItem {
  return {
    id: crypto.randomUUID(),
    kind,
    updatedAt: new Date().toISOString(),
    config: config
      ? parseConfig(config)
      : {
          ...emptyConfig,
          title: kind === "interface" ? "Giao diện mới" : "Component mới",
          fields: [],
        },
  };
}
export function parseLibrary(value: unknown): Library {
  const data = value as Library;
  if (
    !data ||
    data.version !== 2 ||
    !Array.isArray(data.items) ||
    data.items.length > 200
  )
    throw Error("Danh sách giao diện không hợp lệ.");
  const ids = new Set<string>();
  return {
    version: 2,
    items: data.items.map((item) => {
      if (
        !item ||
        typeof item.id !== "string" ||
        !/^[\w-]{1,80}$/.test(item.id) ||
        ids.has(item.id) ||
        !["interface", "component"].includes(item.kind) ||
        typeof item.updatedAt !== "string" ||
        !Number.isFinite(Date.parse(item.updatedAt))
      )
        throw Error("Mục thư viện không hợp lệ.");
      ids.add(item.id);
      return {
        id: item.id,
        kind: item.kind,
        updatedAt: item.updatedAt,
        config: parseConfig(item.config),
      };
    }),
  };
}
export function loadLibrary(user: string): Library {
  const raw = localStorage.getItem(`orbit:interfaces:v2:${user}`);
  if (raw !== null) {
    const library = parseLibrary(JSON.parse(raw));
    // Preserve earlier grouped templates as interfaces; component presets are single controls.
    return {
      ...library,
      items: library.items.map((item) =>
        item.kind === "component" && item.config.fields.length > 1
          ? { ...item, kind: "interface" as const }
          : item,
      ),
    };
  }
  const legacy = localStorage.getItem(`orbit:interface:v1:${user}`);
  return legacy
    ? {
        version: 2,
        items: [newItem("interface", parseConfig(JSON.parse(legacy)))],
      }
    : emptyLibrary;
}
