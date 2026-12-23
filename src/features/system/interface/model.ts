import type { ISchema } from "@formily/react";
import {
  contentImages,
  blanks,
  missingContent,
  contentKinds,
  contentLabel,
  defaultContent,
  parseContent,
  type ContentKind,
  type ContentMap,
} from "./content";

export const components = {
  Input: "Ô nhập văn bản",
  TextArea: "Văn bản nhiều dòng",
  NumberPicker: "Ô nhập số",
  Select: "Danh sách lựa chọn",
  DatePicker: "Ngày tháng",
  Switch: "Công tắc",
  Password: "Mật khẩu",
  Checkbox: "Ô đánh dấu",
  Radio: "Nhóm chọn một",
  CheckboxGroup: "Nhóm chọn nhiều",
  TimePicker: "Giờ phút",
  Slider: "Thanh trượt",
  Rate: "Đánh giá",
} as const;
export const controlNames: Record<ComponentKind, string> = {
  Input: "Input",
  TextArea: "Input.TextArea",
  NumberPicker: "InputNumber",
  Select: "Select",
  DatePicker: "DatePicker",
  Switch: "Switch",
  Password: "Input.Password",
  Checkbox: "Checkbox",
  Radio: "Radio.Group",
  CheckboxGroup: "Checkbox.Group",
  TimePicker: "TimePicker",
  Slider: "Slider",
  Rate: "Rate",
};
export const hasOptions = (kind: ComponentKind) =>
  ["Select", "Radio", "CheckboxGroup"].includes(kind);
export type ComponentKind = keyof typeof components;
type Placed = {
  id: string;
  fullWidth: boolean;
  columnSpan?: number;
  height?: number;
};
// Something customers read, as opposed to a control that collects data.
export type ContentField = {
  [K in ContentKind]: Placed & { kind: K; content: ContentMap[K] };
}[ContentKind];
export type InputField = Placed & {
  kind: ComponentKind;
  name: string;
  title: string;
  placeholder: string;
  required: boolean;
  options: string[];
};
export type DesignerField = InputField | ContentField;
export type DesignerBlock = {
  id: string;
  kind: "Block";
  title: string;
  fullWidth: boolean;
  columnSpan?: number;
  fields: DesignerField[];
};
export type DesignerItem = DesignerField | DesignerBlock;
export type DesignerConfig = {
  version: 1;
  title: string;
  columns: 1 | 2 | 3 | 12;
  canvasSize?: { width: number; height: number };
  fields: DesignerItem[];
};
export const COMPONENT_COLUMNS = 12;
export const MAX_FIELDS = 100;
export const MIN_HEIGHT = 32;
export const MAX_HEIGHT = 800;
// Narrower widgets leave no room for their own controls on a 12-column grid.
export const minSpan = (columns: number) =>
  columns === COMPONENT_COLUMNS ? 2 : 1;
export const gridGap = (columns: number) =>
  columns === COMPONENT_COLUMNS ? 8 : undefined;
export const isBlock = (item: DesignerItem): item is DesignerBlock =>
  item.kind === "Block";
// crypto.randomUUID exists only on https and localhost, not on a LAN address.
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
export const isContent = (item: DesignerItem): item is ContentField =>
  Object.hasOwn(contentKinds, item.kind);
export const fieldLabel = (field: DesignerField) =>
  isContent(field)
    ? contentLabel(field.kind, field.content)
    : field.title || "Chưa đặt nhãn";
export const kindName = (kind: ComponentKind | ContentKind) =>
  Object.hasOwn(contentKinds, kind)
    ? contentKinds[kind as ContentKind]
    : controlNames[kind as ComponentKind];
export const allFields = (config: DesignerConfig): DesignerField[] =>
  config.fields.flatMap((item) => (isBlock(item) ? item.fields : [item]));
export const imageIds = (config: DesignerConfig) => [
  ...new Set(
    allFields(config).flatMap((field) =>
      isContent(field) ? contentImages(field.content) : [],
    ),
  ),
];
export const MAX_PAGE_BYTES = 200_000;
export const configBytes = (config: DesignerConfig) =>
  new TextEncoder().encode(JSON.stringify(config)).length;
// What a customer would notice as missing.
export const unfinished = (config: DesignerConfig) =>
  allFields(config).flatMap((field) => {
    if (!isContent(field)) return [];
    const open = blanks(field.content);
    const missing = [
      missingContent(field),
      open.length ? `còn chỗ cần điền ${open.join(", ")}` : "",
    ].filter(Boolean);
    return missing.length
      ? [`${fieldLabel(field)}: ${missing.join("; ")}`]
      : [];
  });
export const emptyConfig: DesignerConfig = {
  version: 1,
  title: "Biểu mẫu mới",
  columns: 2,
  fields: [],
};
const wideContent: ContentKind[] = [
  "Heading",
  "Paragraph",
  "Notice",
  "Gallery",
  "DataTable",
  "Specs",
  "Process",
  "Faq",
  "Line",
];
export function makeContent(kind: ContentKind): ContentField {
  return {
    id: newId(),
    kind,
    fullWidth: wideContent.includes(kind),
    content: defaultContent(kind),
  } as ContentField;
}
export const makeWidget = (kind: ComponentKind | ContentKind): DesignerField =>
  Object.hasOwn(contentKinds, kind)
    ? makeContent(kind as ContentKind)
    : makeField(kind as ComponentKind);
export function makeField(kind: ComponentKind): InputField {
  const id = newId();
  return {
    id,
    kind,
    name: `field_${id}`,
    title: components[kind],
    placeholder: "",
    required: false,
    fullWidth: kind === "TextArea",
    options: hasOptions(kind) ? ["Lựa chọn 1", "Lựa chọn 2"] : [],
  };
}
const reserved = new Set(["__proto__", "prototype", "constructor"]);
export function validName(name: string) {
  return /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(name) && !reserved.has(name);
}
export function fieldSpan(
  item: Pick<DesignerItem, "fullWidth" | "columnSpan">,
  columns: number,
) {
  return item.fullWidth ? columns : Math.min(item.columnSpan ?? 1, columns);
}
// Only box-shaped controls stretch; for the others a chosen height grows the frame.
const stretches = (kind: ComponentKind) =>
  !["Switch", "Checkbox", "Rate", "Radio", "CheckboxGroup", "Slider"].includes(
    kind,
  );
export function controlStyle(field: InputField): {
  width?: string;
  height?: number;
} {
  if (["Switch", "Checkbox", "Rate"].includes(field.kind)) return {};
  return {
    width: "100%",
    ...(field.height !== undefined && stretches(field.kind)
      ? { height: field.height }
      : {}),
  };
}
// Until a height is chosen, text areas show three lines everywhere.
export const textRows = (field: InputField) =>
  field.kind === "TextArea" && field.height === undefined ? 3 : undefined;
export const sizesPicture = (kind: string) =>
  ["Picture", "Gallery", "Product"].includes(kind);
// Pictures size themselves; other content grows its frame and is never cut off.
export const frameHeight = (field: DesignerField) =>
  (isContent(field) ? sizesPicture(field.kind) : stretches(field.kind))
    ? undefined
    : field.height;
const boundedInteger = (value: unknown, min: number, max: number) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max;
export function parseConfig(value: unknown): DesignerConfig {
  const fail = () => {
    throw new Error(
      "Cấu hình không hợp lệ. Hãy nhập tệp cấu hình được xuất từ trình thiết kế.",
    );
  };
  if (!value || typeof value !== "object") return fail();
  const config = value as DesignerConfig;
  if (
    config.version !== 1 ||
    typeof config.title !== "string" ||
    config.title.length > 120 ||
    ![1, 2, 3, COMPONENT_COLUMNS].includes(config.columns) ||
    !Array.isArray(config.fields)
  )
    return fail();
  if (
    config.canvasSize !== undefined &&
    (!config.canvasSize ||
      !boundedInteger(config.canvasSize.width, 240, 1920) ||
      !boundedInteger(config.canvasSize.height, 240, 1600))
  )
    return fail();
  const names = new Set<string>(),
    ids = new Set<string>();
  let widgets = 0;
  const parsePlace = (field: Placed): Placed => {
    if (
      !field ||
      typeof field !== "object" ||
      typeof field.id !== "string" ||
      !/^[\w-]{1,80}$/.test(field.id) ||
      ids.has(field.id) ||
      typeof field.fullWidth !== "boolean" ||
      (field.columnSpan !== undefined &&
        !boundedInteger(field.columnSpan, 1, COMPONENT_COLUMNS)) ||
      (field.height !== undefined &&
        !boundedInteger(field.height, MIN_HEIGHT, MAX_HEIGHT))
    )
      return fail();
    ids.add(field.id);
    return {
      id: field.id,
      fullWidth: field.fullWidth,
      ...(field.columnSpan !== undefined
        ? { columnSpan: field.columnSpan }
        : {}),
      ...(field.height !== undefined ? { height: field.height } : {}),
    };
  };
  const parseField = (field: DesignerField): DesignerField => {
    const place = parsePlace(field);
    widgets++;
    if (isContent(field))
      return {
        ...place,
        kind: field.kind,
        content: parseContent(field.kind, field.content),
      } as ContentField;
    if (
      !Object.hasOwn(components, field.kind) ||
      typeof field.name !== "string" ||
      !validName(field.name) ||
      names.has(field.name) ||
      typeof field.title !== "string" ||
      field.title.length > 120 ||
      typeof field.placeholder !== "string" ||
      field.placeholder.length > 300 ||
      typeof field.required !== "boolean" ||
      !Array.isArray(field.options) ||
      field.options.length > 100 ||
      field.options.some(
        (option) => typeof option !== "string" || option.length > 200,
      )
    )
      return fail();
    names.add(field.name);
    return {
      ...place,
      kind: field.kind,
      name: field.name,
      title: field.title,
      placeholder: field.placeholder,
      required: field.required,
      options: [...field.options],
    };
  };
  const parseBlock = (block: DesignerBlock & Placed): DesignerBlock => {
    const place = parsePlace(block);
    if (
      block.height !== undefined ||
      typeof block.title !== "string" ||
      block.title.length > 120 ||
      !Array.isArray(block.fields) ||
      !block.fields.length
    )
      return fail();
    return {
      ...place,
      kind: "Block",
      title: block.title,
      // parseField only knows real widgets, so a nested block is rejected.
      fields: block.fields.map(parseField),
    };
  };
  const fields = config.fields.map((item) =>
    item && isBlock(item) ? parseBlock(item) : parseField(item),
  );
  // Counted while parsing, inside blocks as well.
  if (widgets > MAX_FIELDS) return fail();
  return {
    version: 1,
    title: config.title,
    columns: config.columns,
    fields,
    // Named keys only: a copied unknown key could carry an expression.
    ...(config.canvasSize
      ? {
          canvasSize: {
            width: config.canvasSize.width,
            height: config.canvasSize.height,
          },
        }
      : {}),
  };
}
function fieldSchema(field: DesignerField, columns: number): ISchema {
  const cell = {
    fullWidth: field.fullWidth,
    span: fieldSpan(field, columns),
    minHeight: frameHeight(field),
  };
  if (isContent(field))
    return {
      type: "void",
      "x-component": "Cell",
      "x-compile-omitted": ["x-component-props"],
      "x-component-props": cell,
      properties: {
        content: {
          type: "void",
          "x-component": "ContentView",
          // Written by a person: shown as text, never run as an expression.
          "x-compile-omitted": ["x-component-props"],
          "x-component-props": {
            kind: field.kind,
            content: field.content,
            height: field.height,
          },
        },
      },
    };
  return {
    type: "void",
    "x-component": "Cell",
    "x-compile-omitted": ["x-component-props"],
    "x-component-props": cell,
    properties: {
      [field.name]: {
        type: ["NumberPicker", "Slider", "Rate"].includes(field.kind)
          ? "number"
          : ["Switch", "Checkbox"].includes(field.kind)
            ? "boolean"
            : field.kind === "CheckboxGroup"
              ? "array"
              : "string",
        title: field.title,
        // User-authored labels and choices are text, never Formily expressions.
        "x-compile-omitted": ["title", "enum", "x-component-props"],
        required: field.required,
        "x-decorator": "FormItem",
        "x-component":
          field.kind === "TextArea"
            ? "Input.TextArea"
            : field.kind === "Password"
              ? "Password"
              : field.kind === "Radio"
                ? "Radio.Group"
                : field.kind === "CheckboxGroup"
                  ? "Checkbox.Group"
                  : field.kind,
        "x-component-props": {
          placeholder: field.placeholder,
          style: controlStyle(field),
          ...(textRows(field) ? { rows: textRows(field) } : {}),
        },
        ...(hasOptions(field.kind)
          ? {
              enum: field.options
                .filter(Boolean)
                .map((option) => ({ label: option, value: option })),
            }
          : {}),
      },
    },
  };
}
function blockSchema(block: DesignerBlock, columns: number): ISchema {
  return {
    type: "void",
    "x-component": "Cell",
    // The block name is user text, never a Formily expression.
    "x-compile-omitted": ["x-component-props"],
    "x-component-props": {
      title: block.title.trim(),
      fullWidth: block.fullWidth,
      span: fieldSpan(block, columns),
    },
    properties: {
      grid: {
        type: "void",
        "x-component": "Grid",
        "x-compile-omitted": ["x-component-props"],
        "x-component-props": { columns: COMPONENT_COLUMNS },
        properties: Object.fromEntries(
          block.fields.map((field) => [
            field.id,
            fieldSchema(field, COMPONENT_COLUMNS),
          ]),
        ),
      },
    },
  };
}
export function toSchema(config: DesignerConfig): ISchema {
  return {
    type: "object",
    properties: {
      layout: {
        type: "void",
        "x-component": "Grid",
        "x-compile-omitted": ["x-component-props"],
        "x-component-props": { columns: config.columns, ...config.canvasSize },
        properties: Object.fromEntries(
          config.fields.map((item) => [
            item.id,
            isBlock(item)
              ? blockSchema(item, config.columns)
              : fieldSchema(item, config.columns),
          ]),
        ),
      },
    },
  };
}
