import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import {
  emptyConfig,
  makeContent,
  makeField,
  type DesignerConfig,
} from "../src/features/system/interface/model";
import { createPages } from "./pages";

const page = (title = "Tủ bếp"): DesignerConfig => ({
  ...emptyConfig,
  title,
  fields: [makeContent("Heading")],
});
const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const jpeg = Buffer.from("ffd8ffe000104a464946", "hex");
const webp = Buffer.concat([
  Buffer.from("RIFF"),
  Buffer.alloc(4),
  Buffer.from("WEBPVP8 "),
]);
let db: DatabaseSync;
let pages: ReturnType<typeof createPages>;
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  pages = createPages(db);
});

describe("published pages", () => {
  it("keeps the link when updated and shows only what was published", () => {
    const first = pages.publish("ACC-1", "item", page("Bản 1"));
    expect(first.id).toMatch(/^[a-f0-9]{32}$/);
    expect(pages.publicPage(first.id)?.title).toBe("Bản 1");
    const second = pages.publish("ACC-1", "item", page("Bản 2"));
    expect(second.id).toBe(first.id);
    expect(pages.publicPage(first.id)?.title).toBe("Bản 2");
    expect(pages.list("ACC-1")).toHaveLength(1);
  });
  it("shows customers the title and layout, never the owner", () => {
    const { id } = pages.publish("ACC-1", "item", page());
    expect(Object.keys(pages.publicPage(id)!).sort()).toEqual([
      "config",
      "title",
    ]);
    expect(JSON.stringify(pages.publicPage(id))).not.toContain("ACC-1");
  });
  it("ends a link at once and gives a new one next time", () => {
    const { id } = pages.publish("ACC-1", "item", page());
    expect(pages.unpublish("ACC-1", id)).toBe(true);
    expect(pages.publicPage(id)).toBeUndefined();
    expect(pages.unpublish("ACC-1", id)).toBe(false);
    expect(pages.publish("ACC-1", "item", page()).id).not.toBe(id);
  });
  it("separates accounts, except for admin", () => {
    const { id } = pages.publish("ACC-1", "item", page());
    const other = pages.publish("ACC-2", "item", page("Khác"));
    expect(other.id).not.toBe(id);
    expect(pages.unpublish("ACC-2", id)).toBe(false);
    expect(pages.publicPage(id)).toBeDefined();
    expect(pages.list("ACC-2").map((entry) => entry.id)).toEqual([other.id]);
    expect(pages.list("admin")).toHaveLength(2);
    expect(pages.unpublish("admin", id)).toBe(true);
  });
  it.each([
    ["an empty page", { ...page(), fields: [] }],
    ["a password box", { ...page(), fields: [makeField("Password")] }],
    [
      "a password box inside a block",
      {
        ...page(),
        fields: [
          {
            id: "b",
            kind: "Block",
            title: "",
            fullWidth: true,
            fields: [makeField("Password")],
          },
        ],
      },
    ],
    ["a malformed layout", { version: 1 }],
    [
      "a dangerous link",
      {
        ...page(),
        fields: [
          {
            ...makeContent("LinkButton"),
            content: {
              text: "x",
              link: "javascript:alert(1)",
              primary: true,
              align: "left",
            },
          },
        ],
      },
    ],
    [
      "more than 200 KB",
      {
        ...page(),
        fields: Array.from({ length: 50 }, () => ({
          ...makeContent("Paragraph"),
          content: { text: "ă".repeat(5000), align: "left" },
        })),
      },
    ],
  ])("refuses %s", (_name, config) => {
    expect(() =>
      pages.publish("ACC-1", "item", config as DesignerConfig),
    ).toThrow();
    expect(pages.list("ACC-1")).toHaveLength(0);
  });
  it("refuses a bad item id and a 101st page but still updates existing ones", () => {
    expect(() => pages.publish("ACC-1", "../x", page())).toThrow();
    for (let i = 0; i < 100; i++) pages.publish("ACC-1", `item-${i}`, page());
    expect(() => pages.publish("ACC-1", "one-more", page())).toThrow(/100/);
    expect(pages.publish("ACC-1", "item-5", page("Mới")).title).toBe("Mới");
  });
});

describe("page images", () => {
  it.each([
    ["image/png", png],
    ["image/jpeg", jpeg],
    ["image/webp", webp],
  ])("stores %s by its real type", (type, bytes) => {
    const id = pages.addImage("ACC-1", bytes);
    expect(id).toMatch(/^[a-f0-9]{32}$/);
    const image = pages.image(id)!;
    expect(image.type).toBe(type);
    expect(Buffer.from(image.content).equals(bytes)).toBe(true);
  });
  it.each([
    ["nothing", Buffer.alloc(0)],
    ["HTML", Buffer.from("<html><script>alert(1)</script>")],
    ["SVG", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ["GIF", Buffer.from("GIF89a")],
    ["more than 5 MB", Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)])],
  ])("refuses %s", (_name, bytes) => {
    expect(() => pages.addImage("ACC-1", bytes)).toThrow();
  });
  it("stops at 500 images", () => {
    for (let i = 0; i < 500; i++) pages.addImage("ACC-1", png);
    expect(() => pages.addImage("ACC-1", png)).toThrow(/500/);
  });
});
