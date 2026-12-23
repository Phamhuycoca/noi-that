import { useMemo, type CSSProperties, type ReactNode } from "react";
import { createForm } from "@formily/core";
import { connect, createSchemaField } from "@formily/react";
// This adapter publishes CommonJS only; its advertised `esm` entry is absent.
import { Form } from "@designable-next/formily-antd-v6/lib/form/index.js";
import { FormItem } from "@designable-next/formily-antd-v6/lib/form-item/index.js";
import { Input } from "@designable-next/formily-antd-v6/lib/input/index.js";
import { NumberPicker } from "@designable-next/formily-antd-v6/lib/number-picker/index.js";
import { Select } from "@designable-next/formily-antd-v6/lib/select/index.js";
import { DatePicker } from "@designable-next/formily-antd-v6/lib/date-picker/index.js";
import { Switch } from "@designable-next/formily-antd-v6/lib/switch/index.js";
import { Password } from "@designable-next/formily-antd-v6/lib/password/index.js";
import { Checkbox } from "@designable-next/formily-antd-v6/lib/checkbox/index.js";
import { Radio } from "@designable-next/formily-antd-v6/lib/radio/index.js";
import { TimePicker } from "@designable-next/formily-antd-v6/lib/time-picker/index.js";
import { Button, message, Slider as AntSlider, Rate as AntRate } from "antd";
const Slider = connect(AntSlider);
const Rate = connect(AntRate);
import {
  allFields,
  gridGap,
  isContent,
  toSchema,
  type DesignerConfig,
} from "./model";
import { ContentView } from "./ContentView";
import "./styles.css";

function Grid({
  columns,
  children,
  width,
  height,
}: {
  columns: number;
  children: ReactNode;
  width?: number;
  height?: number;
}) {
  return (
    <div
      className="interface-form-grid"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        columnGap: gridGap(columns),
        width,
        maxWidth: "100%",
        minHeight: height,
        alignContent: "start",
      }}
    >
      {children}
    </div>
  );
}
function Cell({
  fullWidth,
  span,
  minHeight,
  title,
  children,
}: {
  title?: string;
  fullWidth: boolean;
  span?: number;
  minHeight?: number;
  children: ReactNode;
}) {
  return (
    <div
      className={`interface-form-cell ${minHeight ? "has-frame" : ""}`}
      style={
        {
          minWidth: 0,
          gridColumn: fullWidth ? "1 / -1" : `span ${span ?? 1}`,
          // Applied below the label, where the designer measures the widget.
          "--interface-frame": minHeight ? `${minHeight}px` : undefined,
        } as CSSProperties
      }
    >
      {title && <h3 className="interface-block-heading">{title}</h3>}
      {children}
    </div>
  );
}
const SchemaField = createSchemaField({
  components: {
    FormItem,
    Input,
    NumberPicker,
    Select,
    DatePicker,
    Switch,
    Password,
    Checkbox,
    Radio,
    TimePicker,
    Slider,
    Rate,
    Grid,
    Cell,
    ContentView,
  },
});

export function Renderer({
  config,
  readOnly = false,
}: {
  config: DesignerConfig;
  // Customers only read: nothing they type is sent anywhere.
  readOnly?: boolean;
}) {
  const canCheck =
    !readOnly && allFields(config).some((field) => !isContent(field));
  const form = useMemo(() => createForm(), []);
  const [msg, context] = message.useMessage();
  return (
    <>
      {context}
      <Form form={form} layout="vertical">
        <SchemaField schema={toSchema(config)} />
        {canCheck && (
          <Button
            type="primary"
            onClick={() => {
              void form
                .submit()
                .then(() =>
                  msg.success(
                    "Dữ liệu hợp lệ. Đây là bản xem trước, dữ liệu chưa được gửi lên máy chủ.",
                  ),
                )
                .catch(() =>
                  msg.warning("Vui lòng kiểm tra các trường bắt buộc."),
                );
            }}
          >
            Kiểm tra biểu mẫu
          </Button>
        )}
      </Form>
    </>
  );
}
