import { sum, type Row } from "../../../model";
export function pack(
  parts: Row[],
  length: number,
  width: number,
  kerf: number,
) {
  type Piece = { x: number; y: number; l: number; w: number; name: string };
  const sheets: Piece[][] = [];
  if (
    !(length > 0 && width > 0 && kerf >= 0) ||
    sum(parts, (r) => +r.qty) > 5000
  )
    return "Kiểm tra kích thước hoặc giới hạn 5.000 chi tiết";
  let x = 0,
    y = 0,
    height = 0;
  for (const r of [...parts].sort((a, b) => +b.width - +a.width)) {
    for (let i = 0; i < +r.qty; i++) {
      let l = +r.length,
        w = +r.width;
      if (
        r.grain === "Cho phép xoay" &&
        (l > length ||
          w > width ||
          (x + l > length && x + w <= length && l <= height)) &&
        w <= length &&
        l <= width
      )
        [l, w] = [w, l];
      if (l > length || w > width) return "Chi tiết vượt khổ tấm: " + r.name;
      if (x + l > length) {
        x = 0;
        y += height + kerf;
        height = 0;
      }
      if (!sheets.length || y + w > width) {
        sheets.push([]);
        x = y = height = 0;
      }
      sheets[sheets.length - 1].push({ x, y, l, w, name: r.name });
      height = Math.max(height, w);
      x += l + kerf;
    }
  }
  return sheets;
}
