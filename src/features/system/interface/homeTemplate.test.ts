import { expect, it } from "vitest";
import { homeTemplate } from "./homeTemplate";
import {
  allFields,
  emptyConfig,
  isContent,
  makeContent,
  parseConfig,
  unfinished,
  type ContentField,
} from "./model";

it("makes a valid page of content widgets, new ones each time", () => {
  const home = homeTemplate();
  expect(parseConfig(home)).toEqual(home);
  expect(allFields(home).every(isContent)).toBe(true);
  const ids = [home, homeTemplate()].flatMap((config) => [
    ...config.fields.map((item) => item.id),
    ...allFields(config).map((field) => field.id),
  ]);
  const own = home.fields.length;
  expect(new Set(ids).size).toBeGreaterThan(own * 2);
  expect(
    homeTemplate().fields.some((item) =>
      home.fields.some((other) => other.id === item.id),
    ),
  ).toBe(false);
});

it("leaves facts about the workshop open and has them reported", () => {
  const gaps = unfinished(homeTemplate()).join("\n");
  for (const open of ["[Tên xưởng]", "[Số điện thoại]", "[Địa chỉ]"])
    expect(gaps).toContain(open);
  expect(gaps).toContain("chưa có link");
  expect(gaps).toContain("chưa có ảnh");
});

it("reports every blank in nested texts, once per widget", () => {
  const faq = {
    ...makeContent("Faq"),
    content: {
      items: [
        { question: "Giá?", answer: "Từ [giá] đến [giá], [cách tính]." },
        { question: "Bao lâu?", answer: "Xong." },
      ],
    },
  } as ContentField;
  expect(unfinished({ ...emptyConfig, fields: [faq] })).toEqual([
    "Hỏi đáp thu gọn: còn chỗ cần điền [giá], [cách tính]",
  ]);
  expect(
    unfinished({ ...emptyConfig, fields: [makeContent("Heading")] }),
  ).toEqual([]);
});
