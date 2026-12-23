import { fieldLabel, type InputField } from "./model";

export const FieldLabel = ({ field }: { field: InputField }) => (
  <div className="interface-block-label">
    {field.required && <span className="interface-required">* </span>}
    {fieldLabel(field)}
  </div>
);
