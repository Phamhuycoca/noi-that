import type { ISchema } from "@formily/react";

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
export type DesignerField = {
  id: string;
  kind: ComponentKind;
  name: string;
  title: string;
  placeholder: string;
  required: boolean;
  fullWidth: boolean;
  columnSpan?: number;
  height?: number;
  options: string[];
};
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
export const allFields = (config: DesignerConfig): DesignerField[] =>
  config.fields.flatMap((item) => (isBlock(item) ? item.fields : [item]));
export const emptyConfig: DesignerConfig = {
  version: 1,
  title: "Biểu mẫu mới",
  columns: 2,
  fields: [],
};
export function makeField(kind: ComponentKind): DesignerField {
  const id = crypto.randomUUID();
  return {
    id,
    kind,
    name: `field_${id.replaceAll("-", "")}`,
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
export function controlStyle(field: DesignerField): {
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
export const textRows = (field: DesignerField) =>
  field.kind === "TextArea" && field.height === undefined ? 3 : undefined;
export const frameHeight = (field: DesignerField) =>
  stretches(field.kind) ? undefined : field.height;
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
  const parseField = (field: DesignerField): DesignerField => {
    if (
      !field ||
      typeof field !== "object" ||
      typeof field.id !== "string" ||
      !/^[\w-]{1,80}$/.test(field.id) ||
      !Object.hasOwn(components, field.kind) ||
      typeof field.name !== "string" ||
      !validName(field.name) ||
      names.has(field.name) ||
      ids.has(field.id) ||
      typeof field.title !== "string" ||
      field.title.length > 120 ||
      typeof field.placeholder !== "string" ||
      field.placeholder.length > 300 ||
      typeof field.required !== "boolean" ||
      typeof field.fullWidth !== "boolean" ||
      (field.columnSpan !== undefined &&
        !boundedInteger(field.columnSpan, 1, COMPONENT_COLUMNS)) ||
      (field.height !== undefined &&
        !boundedInteger(field.height, MIN_HEIGHT, MAX_HEIGHT)) ||
      !Array.isArray(field.options) ||
      field.options.length > 100 ||
      field.options.some(
        (option) => typeof option !== "string" || option.length > 200,
      )
    )
      return fail();
    names.add(field.name);
    ids.add(field.id);
    return {
      id: field.id,
      kind: field.kind,
      name: field.name,
      title: field.title,
      placeholder: field.placeholder,
      required: field.required,
      fullWidth: field.fullWidth,
      ...(field.columnSpan !== undefined
        ? { columnSpan: field.columnSpan }
        : {}),
      ...(field.height !== undefined ? { height: field.height } : {}),
      options: [...field.options],
    };
  };
  const parseBlock = (block: DesignerBlock): DesignerBlock => {
    if (
      typeof block.id !== "string" ||
      !/^[\w-]{1,80}$/.test(block.id) ||
      ids.has(block.id) ||
      typeof block.title !== "string" ||
      block.title.length > 120 ||
      typeof block.fullWidth !== "boolean" ||
      (block.columnSpan !== undefined &&
        !boundedInteger(block.columnSpan, 1, COMPONENT_COLUMNS)) ||
      !Array.isArray(block.fields) ||
      !block.fields.length
    )
      return fail();
    ids.add(block.id);
    return {
      id: block.id,
      kind: "Block",
      title: block.title,
      fullWidth: block.fullWidth,
      ...(block.columnSpan !== undefined
        ? { columnSpan: block.columnSpan }
        : {}),
      // parseField only knows real controls, so a nested block is rejected.
      fields: block.fields.map(parseField),
    };
  };
  const fields = config.fields.map((item) =>
    item && isBlock(item) ? parseBlock(item) : parseField(item),
  );
  // Every widget, inside a block or not, has registered its unique name.
  if (names.size > MAX_FIELDS) return fail();
  return {
    version: 1,
    title: config.title,
    columns: config.columns,
    fields,
    ...(config.canvasSize ? { canvasSize: { ...config.canvasSize } } : {}),
  };
}
function fieldSchema(field: DesignerField, columns: number): ISchema {
  return {
    type: "void",
    "x-component": "Cell",
    "x-component-props": {
      fullWidth: field.fullWidth,
      span: fieldSpan(field, columns),
      minHeight: frameHeight(field),
    },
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
