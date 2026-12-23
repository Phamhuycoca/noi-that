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
  options: string[];
};
export type DesignerConfig = {
  version: 1;
  title: string;
  columns: 1 | 2 | 3;
  canvasSize?: { width: number; height: number };
  fields: DesignerField[];
};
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
export function fieldSpan(field: DesignerField, columns: number) {
  return field.fullWidth ? columns : Math.min(field.columnSpan ?? 1, columns);
}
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
    ![1, 2, 3].includes(config.columns) ||
    !Array.isArray(config.fields) ||
    config.fields.length > 100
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
  const fields = config.fields.map((field) => {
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
        !boundedInteger(field.columnSpan, 1, 3)) ||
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
      options: [...field.options],
    };
  });
  return {
    version: 1,
    title: config.title,
    columns: config.columns,
    fields,
    ...(config.canvasSize ? { canvasSize: { ...config.canvasSize } } : {}),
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
          config.fields.map((field) => [
            field.id,
            {
              type: "void",
              "x-component": "Cell",
              "x-component-props": {
                fullWidth: field.fullWidth,
                span: fieldSpan(field, config.columns),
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
                    style: {
                      width: ["Switch", "Checkbox", "Rate"].includes(field.kind)
                        ? undefined
                        : "100%",
                    },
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
            },
          ]),
        ),
      },
    },
  };
}
