import { describe, expect, it } from "vitest";
import {
  allFields,
  emptyConfig,
  isBlock,
  makeField,
  parseConfig,
  type DesignerBlock,
  type DesignerConfig,
  type InputField,
} from "./model";
import {
  copyFields,
  instantiate,
  newItem,
  parseLibrary,
  toComponentConfig,
} from "./library";

describe("saved interface and component library", () => {
  it("instantiates independent fields without changing the component template", () => {
    const config = {
      ...emptyConfig,
      fields: [makeField("Select"), makeField("Input")],
    };
    const first = copyFields(config),
      second = copyFields(config);
    expect(
      new Set([...first, ...second].map((field) => (field as InputField).name))
        .size,
    ).toBe(4);
    (first[0] as InputField).options.push("New option");
    expect(config.fields[0].options).toHaveLength(2);
    expect((second[0] as InputField).options).toHaveLength(2);
  });
  it("round trips a mixed library and rejects duplicate records and invalid nested configs", () => {
    const item = newItem("interface");
    const component = newItem("component", {
      ...emptyConfig,
      fields: [makeField("Input")],
    });
    const library = { version: 2, items: [item, component] };
    expect(parseLibrary(JSON.parse(JSON.stringify(library)))).toEqual(library);
    expect(() => parseLibrary({ version: 2, items: [item, item] })).toThrow();
    expect(() =>
      parseLibrary({ version: 2, items: [{ ...item, config: {} }] }),
    ).toThrow();
    expect(() => parseLibrary({ version: 2, items: [null] })).toThrow();
  });
});

describe("component layout", () => {
  const customer: DesignerConfig = {
    ...emptyConfig,
    title: "Khách hàng",
    columns: 12,
    fields: [
      { ...makeField("Input"), columnSpan: 8, height: 60 },
      { ...makeField("Select"), columnSpan: 4 },
    ],
  };
  it("opens an old single-widget component at full width", () => {
    const old = { ...emptyConfig, fields: [makeField("Input")] };
    for (const columns of [1, 2] as const) {
      const next = toComponentConfig({ ...old, columns });
      expect(next.columns).toBe(12);
      expect(next.fields[0].fullWidth).toBe(true);
    }
  });
  it("keeps the proportions of old layouts and leaves 12-column layouts alone", () => {
    const old = {
      ...emptyConfig,
      columns: 2 as const,
      fields: [makeField("Input"), makeField("TextArea")],
    };
    const next = toComponentConfig(old);
    expect(next.fields[0]).toMatchObject({ columnSpan: 6, fullWidth: false });
    expect(next.fields[1].fullWidth).toBe(true);
    expect(toComponentConfig(customer)).toEqual(customer);
  });
  it("flattens a half-width block to its share of the row", () => {
    const [block] = instantiate(customer) as DesignerBlock[];
    const next = toComponentConfig({
      ...emptyConfig,
      columns: 2,
      fields: [{ ...block, fullWidth: false, columnSpan: 1 }],
    });
    expect(next.fields.some(isBlock)).toBe(false);
    expect(next.fields.map((field) => field.columnSpan)).toEqual([4, 2]);
  });
  it("adds the same component twice as independent, valid blocks", () => {
    const fields = [...instantiate(customer), ...instantiate(customer)];
    expect(fields.every(isBlock)).toBe(true);
    expect(fields.map((block) => (block as DesignerBlock).title)).toEqual([
      "Khách hàng",
      "Khách hàng",
    ]);
    const config = parseConfig({ ...emptyConfig, fields });
    expect(
      new Set(allFields(config).map((field) => (field as InputField).name))
        .size,
    ).toBe(4);
    expect(allFields(config)[2]).toMatchObject({ columnSpan: 8, height: 60 });
  });
  it("adds a single-widget component as a loose widget sized for the interface", () => {
    const single = { ...customer, fields: [customer.fields[0]] };
    const [field] = instantiate(single);
    expect(isBlock(field)).toBe(false);
    expect(field).toMatchObject({ fullWidth: false, height: 60 });
    expect(field.columnSpan).toBeUndefined();
  });
  it("copies blocks deeply with new ids and names", () => {
    const [block] = instantiate(customer) as DesignerBlock[];
    const [copy] = copyFields({
      ...emptyConfig,
      fields: [block],
    }) as DesignerBlock[];
    expect(copy.id).not.toBe(block.id);
    expect(copy.fields[1].id).not.toBe(block.fields[1].id);
    expect((copy.fields[1] as InputField).name).not.toBe(
      (block.fields[1] as InputField).name,
    );
    (copy.fields[1] as InputField).options.push("Khác");
    expect((block.fields[1] as InputField).options).toHaveLength(2);
  });
});
