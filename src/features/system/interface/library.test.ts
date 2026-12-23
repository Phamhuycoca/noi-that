import { describe, expect, it } from "vitest";
import { emptyConfig, makeField } from "./model";
import { copyFields, newItem, parseLibrary } from "./library";

describe("saved interface and component library", () => {
  it("instantiates independent fields without changing the component template", () => {
    const config = {
      ...emptyConfig,
      fields: [makeField("Select"), makeField("Input")],
    };
    const first = copyFields(config),
      second = copyFields(config);
    expect(new Set([...first, ...second].map((field) => field.name)).size).toBe(
      4,
    );
    first[0].options.push("New option");
    expect(config.fields[0].options).toHaveLength(2);
    expect(second[0].options).toHaveLength(2);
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
