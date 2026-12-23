import { expect, it } from "vitest";
import { stripMetadata } from "./metadata";

const text = (value: string) => Buffer.from(value, "latin1");
const segment = (marker: number, body: Buffer) => {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
};
// Big-endian TIFF with an orientation entry, followed by "coordinates".
const exif = (orientation: number) =>
  Buffer.concat([
    text("Exif\0\0MM\0*\0\0\0\x08"),
    Buffer.from([0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0]),
    Buffer.alloc(4),
    text("GPS-SECRET"),
  ]);
const scan = Buffer.concat([
  segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0])),
  Buffer.from([0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56]),
]);
const jpeg = (orientation: number) =>
  Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    segment(0xe0, text("JFIF\0rest")),
    segment(0xe1, exif(orientation)),
    segment(0xe1, text("http://ns.adobe.com/xap/1.0/\0XMP-SECRET")),
    segment(0xe2, text("ICC_PROFILE\0colours")),
    segment(0xe2, text("MPF\0SECRET")),
    segment(0xfe, text("comment SECRET")),
    segment(0xdb, Buffer.alloc(65, 1)),
    scan,
    segment(0xc4, Buffer.alloc(5, 2)),
    scan,
    Buffer.from([0xff, 0xd9]),
    text("motion photo SECRET"),
  ]);

it("removes location and other notes from a JPEG but keeps the picture", () => {
  const clean = stripMetadata(jpeg(1), "image/jpeg");
  expect(clean.includes("SECRET")).toBe(false);
  expect(
    clean.equals(
      Buffer.concat([
        Buffer.from([0xff, 0xd8]),
        segment(0xe0, text("JFIF\0rest")),
        segment(0xe2, text("ICC_PROFILE\0colours")),
        segment(0xdb, Buffer.alloc(65, 1)),
        scan,
        segment(0xc4, Buffer.alloc(5, 2)),
        scan,
        Buffer.from([0xff, 0xd9]),
      ]),
    ),
  ).toBe(true);
});

it("keeps a phone photo upright", () => {
  const clean = stripMetadata(jpeg(6), "image/jpeg");
  expect(clean.includes("SECRET")).toBe(false);
  expect(clean.includes("Exif\0\0")).toBe(true);
  // Reading its own output finds the same orientation again.
  expect(stripMetadata(clean, "image/jpeg").equals(clean)).toBe(true);
});

it("removes notes from PNG and WebP", () => {
  const chunk = (name: string, body: Buffer) => {
    const size = Buffer.alloc(4);
    size.writeUInt32BE(body.length);
    return Buffer.concat([size, text(name), body, Buffer.alloc(4)]);
  };
  const head = Buffer.from("89504e470d0a1a0a", "hex");
  const keep = [chunk("IHDR", Buffer.alloc(13)), chunk("IDAT", text("abc"))];
  const end = chunk("IEND", Buffer.alloc(0));
  expect(
    stripMetadata(
      Buffer.concat([
        head,
        keep[0],
        chunk("eXIf", text("SECRET")),
        chunk("iTXt", text("SECRET")),
        keep[1],
        end,
        text("SECRET"),
      ]),
      "image/png",
    ).equals(Buffer.concat([head, ...keep, end])),
  ).toBe(true);

  const part = (name: string, body: Buffer) => {
    const size = Buffer.alloc(4);
    size.writeUInt32LE(body.length);
    return Buffer.concat([
      text(name),
      size,
      body,
      Buffer.alloc(body.length % 2),
    ]);
  };
  const riff = (...parts: Buffer[]) => {
    const body = Buffer.concat([text("WEBP"), ...parts]);
    const size = Buffer.alloc(4);
    size.writeUInt32LE(body.length);
    return Buffer.concat([text("RIFF"), size, body]);
  };
  const flags = (value: number) =>
    Buffer.from([value, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  expect(
    stripMetadata(
      riff(
        part("VP8X", flags(0x3c)),
        part("VP8 ", text("abc")),
        part("EXIF", text("SECRET")),
        part("XMP ", text("SECRET")),
      ),
      "image/webp",
    ).equals(riff(part("VP8X", flags(0x30)), part("VP8 ", text("abc")))),
  ).toBe(true);
});

it("survives cut-off files", () => {
  for (const [type, bytes] of [
    ["image/jpeg", jpeg(6)],
    ["image/png", Buffer.from("89504e470d0a1a0a0000000d49484452", "hex")],
    ["image/webp", text("RIFF\x10\0\0\0WEBPVP8 \xff\0\0\0")],
  ] as const)
    for (let end = 12; end < bytes.length; end++)
      expect(() => stripMetadata(bytes.subarray(0, end), type)).not.toThrow();
});
