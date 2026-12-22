import { Button, Empty, InputNumber, Select } from "antd";
import { useState } from "react";
import { find, sum, type Row } from "../../../model";
import { pack } from "./pack";
export function LayoutCut({ rows }: { rows: Row[] }) {
  const [l, L] = useState(2440),
    [w, W] = useState(1220),
    [k, K] = useState(3);
  const cuts = find(rows, "cut");
  const [filter, F] = useState("");
  const options = Array.from(
    new Set(cuts.map((x) => x.material + " / " + x.thick)),
  );
  const parts = cuts.filter(
    (x) => x.material + " / " + x.thick === (filter || options[0]),
  );
  const result = pack(parts, l, w, k);
  const area = sum(parts, (r) => +r.qty * +r.width * +r.length);
  return (
    <section>
      <div className="row">
        <Select
          style={{ minWidth: 240 }}
          value={filter || options[0]}
          onChange={F}
          placeholder="Chọn vật tư"
          options={options.map((v) => ({
            value: v,
            label:
              (rows.find((x) => x.id === v.split(" / ")[0])?.name || v) +
              " · " +
              v.split(" / ")[1] +
              " mm",
          }))}
        />
        {[
          ["Dài", l, L],
          ["Rộng", w, W],
          ["Mạch cưa", k, K],
        ].map(([title, value, fn]) => (
          <label key={String(title)}>
            {String(title)} (mm){" "}
            <InputNumber
              min={0}
              value={Number(value)}
              onChange={(v) => {
                if (typeof fn === "function") fn(v || 0);
              }}
            />
          </label>
        ))}
        <Button onClick={() => window.print()}>In sơ đồ</Button>
      </div>
      {typeof result === "string" ? (
        <p>{result}</p>
      ) : result.length ? (
        <>
          <p>
            {result.length} tấm · Tận dụng{" "}
            {((area * 100) / (l * w * result.length)).toFixed(1)}% ·{" "}
            {(area / 1e6).toFixed(2)} m² ·{" "}
            {sum(parts, (r) => +r.qty * +r.edge) / 1000} m chỉ cạnh
          </p>
          {result.map((sheet, i) => (
            <div key={i} className="sheet">
              <h3>Tấm {i + 1}</h3>
              <svg viewBox={"0 0 " + l + " " + w}>
                {sheet.map((p, j) => (
                  <g key={j}>
                    <rect
                      x={p.x}
                      y={p.y}
                      width={p.l}
                      height={p.w}
                      fill={j % 2 ? "#cddfda" : "#ebd8ba"}
                      stroke="#30534d"
                    />
                    <text
                      x={p.x + p.l / 2}
                      y={p.y + p.w / 2}
                      textAnchor="middle"
                      fontSize={Math.min(
                        36,
                        p.w / 3,
                        p.l / (p.name.length + 12),
                      )}
                    >
                      {p.name} {p.l}×{p.w}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          ))}
        </>
      ) : (
        <Empty description="Thêm chi tiết trong Danh sách cắt" />
      )}
    </section>
  );
}
