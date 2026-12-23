import { describe, expect, it } from "vitest";
import {
  allFields,
  controlStyle,
  emptyConfig,
  frameHeight,
  makeField,
  parseConfig,
  toSchema,
  type DesignerBlock,
} from "./model";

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

describe("component blocks and widget sizes", () => {
  const inner = {
    ...makeField("Input"),
    name: "customer",
    columnSpan: 6,
    height: 48,
  };
  const block: DesignerBlock = {
    id: "b1",
    kind: "Block",
    title: "Khách",
    fullWidth: true,
    fields: [inner],
  };
  it("round-trips a block with sized widgets", () => {
    const config = { ...emptyConfig, fields: [block] };
    expect(parseConfig(JSON.parse(JSON.stringify(config)))).toEqual(config);
    expect(allFields(config)).toEqual([inner]);
  });
  it.each([
    ["height below the minimum", [{ ...inner, height: 31 }]],
    ["height above the maximum", [{ ...inner, height: 801 }]],
    ["fractional height", [{ ...inner, height: 40.5 }]],
    ["span wider than the grid", [{ ...inner, columnSpan: 13 }]],
    ["nested block", [{ ...block, fields: [{ ...block, id: "b2" }] }]],
    ["empty block", [{ ...block, fields: [] }]],
    ["name reused outside the block", [block, { ...inner, id: "other" }]],
    ["id reused outside the block", [block, { ...inner, name: "other" }]],
    [
      "more than 100 widgets including nested ones",
      [
        {
          ...block,
          fields: Array.from({ length: 100 }, () => makeField("Input")),
        },
        makeField("Input"),
      ],
    ],
  ])("rejects %s", (_, fields) => {
    expect(() => parseConfig({ ...emptyConfig, fields })).toThrow();
  });
  it("accepts 100 widgets in one block and rejects an unknown grid", () => {
    const fields = [
      {
        ...block,
        fields: Array.from({ length: 100 }, () => makeField("Input")),
      },
    ];
    expect(allFields(parseConfig({ ...emptyConfig, fields }))).toHaveLength(
      100,
    );
    expect(() => parseConfig({ ...emptyConfig, columns: 4 })).toThrow();
  });
  it("nests a 12-column grid with exact sizes in the schema", () => {
    const schema = JSON.parse(
      JSON.stringify(toSchema({ ...emptyConfig, fields: [block] })),
    );
    const grid = schema.properties.layout.properties.b1.properties.grid;
    expect(grid["x-component-props"].columns).toBe(12);
    const cell = grid.properties[inner.id];
    expect(cell["x-component-props"].span).toBe(6);
    expect(cell.properties.customer["x-component-props"].style.height).toBe(48);
  });
  it("sizes only the frame of controls with a fixed shape", () => {
    for (const kind of ["Switch", "Checkbox", "Rate"] as const) {
      const field = { ...makeField(kind), height: 80 };
      expect(controlStyle(field)).toEqual({});
      expect(frameHeight(field)).toBe(80);
    }
    for (const kind of ["Radio", "CheckboxGroup", "Slider"] as const) {
      const field = { ...makeField(kind), height: 80 };
      expect(controlStyle(field)).toEqual({ width: "100%" });
      expect(frameHeight(field)).toBe(80);
    }
    expect(controlStyle(inner)).toEqual({ width: "100%", height: 48 });
    expect(frameHeight(inner)).toBeUndefined();
  });
  it("gives an automatic text area the same three rows as the designer", () => {
    const area = { ...makeField("TextArea"), name: "notes" };
    const props = (field: typeof area) =>
      JSON.parse(JSON.stringify(toSchema({ ...emptyConfig, fields: [field] })))
        .properties.layout.properties[field.id].properties.notes[
        "x-component-props"
      ];
    expect(props(area).rows).toBe(3);
    expect(props({ ...area, height: 90 }).rows).toBeUndefined();
  });
});
