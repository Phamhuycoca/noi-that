// Phones write where and when a photo was taken into the file. Published
// pictures are open to anyone with the link, so everything that is not needed to
// draw the picture is left out. Pixels are untouched. A cut-off file loses its
// incomplete tail.
export type ImageType = "image/png" | "image/jpeg" | "image/webp";

export function stripMetadata(bytes: Buffer, type: ImageType): Buffer {
  if (type === "image/jpeg") return stripJpeg(bytes);
  return type === "image/png" ? stripPng(bytes) : stripWebp(bytes);
}

const EXIF = "Exif\0\0";
const startsWith = (body: Buffer, text: string) =>
  body.subarray(0, text.length).toString("latin1") === text;

// The one note that changes how a photo looks: which way is up.
function orientation(body: Buffer) {
  if (!startsWith(body, EXIF)) return 1;
  const tiff = body.subarray(EXIF.length);
  const little = startsWith(tiff, "II");
  const short = (at: number) =>
    little ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at);
  const long = (at: number) =>
    little ? tiff.readUInt32LE(at) : tiff.readUInt32BE(at);
  try {
    const start = long(4);
    for (let entry = 0; entry < short(start); entry++) {
      const at = start + 2 + entry * 12;
      if (short(at) === 0x0112) return short(at + 8);
    }
  } catch {
    // Damaged notes are dropped like the rest.
  }
  return 1;
}
const orientationSegment = (value: number) =>
  Buffer.concat([
    Buffer.from([0xff, 0xe1, 0, 34]),
    Buffer.from(EXIF, "latin1"),
    Buffer.from("MM\0*\0\0\0\x08", "latin1"),
    // One entry: tag 0x0112, type short, count 1, then no further directory.
    Buffer.from([0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0]),
    Buffer.alloc(4),
  ]);

function stripJpeg(bytes: Buffer) {
  const kept = [bytes.subarray(0, 2)];
  let at = 2;
  while (at + 1 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    if (marker === 0xd9) {
      // Whatever follows the picture (a motion photo, a second image) goes too.
      kept.push(bytes.subarray(at, at + 2));
      break;
    }
    if (at + 4 > bytes.length) break;
    let end = at + 2 + bytes.readUInt16BE(at + 2);
    if (end > bytes.length) break;
    const body = bytes.subarray(at + 4, end);
    if (marker === 0xda) {
      // Compressed data runs until a marker that is neither escaped nor a restart.
      while (
        end < bytes.length &&
        !(
          bytes[end] === 0xff &&
          end + 1 < bytes.length &&
          bytes[end + 1] !== 0 &&
          (bytes[end + 1] < 0xd0 || bytes[end + 1] > 0xd7)
        )
      )
        end++;
    }
    const app = marker >= 0xe0 && marker <= 0xef;
    if (marker === 0xe1) {
      const turned = orientation(body);
      if (turned >= 2 && turned <= 8) kept.push(orientationSegment(turned));
    } else if (
      marker === 0xe0
        ? startsWith(body, "JFIF\0")
        : marker === 0xe2
          ? startsWith(body, "ICC_PROFILE\0")
          : marker === 0xee
            ? startsWith(body, "Adobe")
            : !app && marker !== 0xfe
    )
      kept.push(bytes.subarray(at, end));
    at = end;
  }
  return Buffer.concat(kept);
}

function stripPng(bytes: Buffer) {
  const kept = [bytes.subarray(0, 8)];
  let at = 8;
  while (at + 12 <= bytes.length) {
    const end = at + 12 + bytes.readUInt32BE(at);
    if (end > bytes.length) break;
    const name = bytes.toString("latin1", at + 4, at + 8);
    if (!["eXIf", "tEXt", "zTXt", "iTXt", "tIME"].includes(name))
      kept.push(bytes.subarray(at, end));
    if (name === "IEND") break;
    at = end;
  }
  return Buffer.concat(kept);
}

function stripWebp(bytes: Buffer) {
  const kept: Buffer[] = [];
  let at = 12;
  while (at + 8 <= bytes.length) {
    const size = bytes.readUInt32LE(at + 4);
    const end = at + 8 + size + (size % 2);
    if (end > bytes.length) break;
    const name = bytes.toString("latin1", at, at + 4);
    if (name === "VP8X" && size) {
      const header = Buffer.from(bytes.subarray(at, end));
      // The header announces the notes; clear those two flags.
      header[8] &= ~0x0c;
      kept.push(header);
    } else if (name !== "EXIF" && name !== "XMP ")
      kept.push(bytes.subarray(at, end));
    at = end;
  }
  const head = Buffer.from(bytes.subarray(0, 12));
  head.writeUInt32LE(4 + kept.reduce((sum, part) => sum + part.length, 0), 4);
  return Buffer.concat([head, ...kept]);
}
