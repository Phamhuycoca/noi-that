import {
  Input,
  InputNumber,
  Select,
  DatePicker,
  Switch,
  Checkbox,
  Radio,
  TimePicker,
  Slider,
  Rate,
} from "antd";
import { controlStyle, type DesignerField } from "./model";

// The canvas shows real Ant Design controls. The surrounding card owns selection.
export function ControlPreview({ field }: { field: DesignerField }) {
  const props = {
    placeholder: field.placeholder || undefined,
    style: controlStyle(field),
  };
  const options = field.options
    .filter(Boolean)
    .map((value) => ({ label: value, value }));
  switch (field.kind) {
    case "Input":
      return <Input {...props} />;
    case "TextArea":
      return (
        <Input.TextArea
          {...props}
          rows={field.height === undefined ? 3 : undefined}
        />
      );
    case "Password":
      return <Input.Password {...props} autoComplete="new-password" />;
    case "NumberPicker":
      return <InputNumber {...props} />;
    case "Select":
      return <Select {...props} options={options} />;
    case "DatePicker":
      return <DatePicker {...props} />;
    case "TimePicker":
      return <TimePicker {...props} />;
    case "Switch":
      return <Switch />;
    case "Checkbox":
      return <Checkbox />;
    case "Radio":
      return <Radio.Group style={props.style} options={options} />;
    case "CheckboxGroup":
      return <Checkbox.Group style={props.style} options={options} />;
    case "Slider":
      return (
        <Slider style={field.height ? { height: field.height } : undefined} />
      );
    case "Rate":
      return <Rate />;
  }
}
