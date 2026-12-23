import { describe, expect, it } from "vitest";
import { emptyConfig, makeField, parseConfig, toSchema } from "./model";

describe("interface configuration", () => {
  it("round-trips exported configuration and rejects duplicate data keys", () => {
    const field = makeField("Select");
    const config = { ...emptyConfig, fields: [field] };
    expect(parseConfig(JSON.parse(JSON.stringify(config)))).toEqual(config);
    expect(() =>
      parseConfig({ ...config, fields: [field, { ...field, id: "other" }] }),
    ).toThrow();
  });
  it("rejects malformed files, unsupported controls and unsafe field paths", () => {
    for (const value of [
      null,
      {},
      { ...emptyConfig, fields: [null] },
      { ...emptyConfig, columns: 7 },
    ]) {
      expect(() => parseConfig(value)).toThrow();
    }
    for (const name of ["constructor", "__proto__", "nested.path", ""]) {
      expect(() =>
        parseConfig({
          ...emptyConfig,
          fields: [{ ...makeField("Input"), name }],
        }),
      ).toThrow();
    }
    expect(() =>
      parseConfig({
        ...emptyConfig,
        fields: [{ ...makeField("Input"), kind: "Unknown" }],
      }),
    ).toThrow();
  });
  it("preserves data types, validation, order and layout in Formily schema", () => {
    const count = {
      ...makeField("NumberPicker"),
      name: "quantity",
      required: true,
    };
    const notes = { ...makeField("TextArea"), name: "notes", fullWidth: true };
    const schema = JSON.parse(
      JSON.stringify(toSchema({ ...emptyConfig, fields: [count, notes] })),
    );
    const layout = schema.properties.layout;
    expect(Object.keys(layout.properties)).toEqual([count.id, notes.id]);
    expect(layout.properties[count.id].properties.quantity).toMatchObject({
      type: "number",
      required: true,
      "x-component": "NumberPicker",
    });
    expect(layout.properties[notes.id]["x-component-props"].fullWidth).toBe(
      true,
    );
    expect(layout.properties[notes.id].properties.notes["x-component"]).toBe(
      "Input.TextArea",
    );
  });
});
