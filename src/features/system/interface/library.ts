import {
  allFields,
  COMPONENT_COLUMNS,
  emptyConfig,
  fieldSpan,
  isBlock,
  isContent,
  makeField,
  makeWidget,
  newId,
  parseConfig,
  type DesignerBlock,
  type DesignerConfig,
  type DesignerField,
  type DesignerItem,
} from "./model";

export type LibraryItem = {
  id: string;
  kind: "interface" | "component";
  config: DesignerConfig;
  updatedAt: string;
};
export type Library = { version: 2; items: LibraryItem[] };
export const emptyLibrary: Library = { version: 2, items: [] };
function copyField(field: DesignerField): DesignerField {
  if (isContent(field)) return { ...structuredClone(field), id: newId() };
  const { id, name } = makeField(field.kind);
  return { ...field, id, name, options: [...field.options] };
}
export function copyFields(config: DesignerConfig): DesignerItem[] {
  return config.fields.map((item) =>
    isBlock(item)
      ? { ...item, id: newId(), fields: item.fields.map(copyField) }
      : copyField(item),
  );
}
// Components are always laid out on 12 columns; older layouts keep their proportions.
export function toComponentConfig(config: DesignerConfig): DesignerConfig {
  const scale = (item: DesignerItem) =>
    fieldSpan(item, config.columns) / config.columns;
  const resized = (field: DesignerField, share: number): DesignerField =>
    share === 1
      ? { ...field, fullWidth: true, columnSpan: undefined }
      : {
          ...field,
          fullWidth: false,
          columnSpan: Math.max(1, Math.round(share * COMPONENT_COLUMNS)),
        };
  if (config.columns === COMPONENT_COLUMNS && !config.fields.some(isBlock))
    return config;
  const fields = config.fields.flatMap((item) =>
    isBlock(item)
      ? item.fields.map((field) =>
          resized(
            field,
            scale(item) *
              (fieldSpan(field, COMPONENT_COLUMNS) / COMPONENT_COLUMNS),
          ),
        )
      : [resized(item, scale(item))],
  );
  return {
    ...config,
    columns: COMPONENT_COLUMNS,
    fields:
      fields.length === 1 ? fields.map((field) => resized(field, 1)) : fields,
  };
}
// A component file opened in an interface becomes one block on the usual grid.
export function toInterfaceConfig(config: DesignerConfig): DesignerConfig {
  return config.columns === COMPONENT_COLUMNS
    ? { ...emptyConfig, title: config.title, fields: instantiate(config) }
    : config;
}
export function toBlock(config: DesignerConfig): DesignerBlock {
  return {
    id: newId(),
    kind: "Block",
    title: config.title,
    fullWidth: true,
    fields: allFields(toComponentConfig(config)).map(copyField),
  };
}
// One widget stays editable in place; several keep their layout as a block.
export function instantiate(config: DesignerConfig): DesignerItem[] {
  const fields = allFields(config);
  if (fields.length !== 1) return fields.length ? [toBlock(config)] : [];
  return [
    {
      ...copyField(fields[0]),
      fullWidth: makeWidget(fields[0].kind).fullWidth,
      columnSpan: undefined,
    },
  ];
}
export function newItem(
  kind: LibraryItem["kind"],
  config?: DesignerConfig,
): LibraryItem {
  return {
    id: newId(),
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
  if (raw !== null) return parseLibrary(JSON.parse(raw));
  const legacy = localStorage.getItem(`orbit:interface:v1:${user}`);
  return legacy
    ? {
        version: 2,
        items: [newItem("interface", parseConfig(JSON.parse(legacy)))],
      }
    : emptyLibrary;
}
