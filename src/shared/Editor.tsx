import { payroll } from "../features/hr/pay/calculate";
import { Button, Drawer, Input, Select, QRCode } from "antd";
import { useState } from "react";
import {
  schema,
  labels,
  refs,
  choices,
  numbers,
  dates,
  today,
  lines,
  lineTotal,
  total,
  find,
  type Row,
} from "../model";
import { money } from "./report";

export function Editor({
  initial,
  rows,
  close,
  submit,
  busy,
}: {
  initial: Row;
  rows: Row[];
  close: () => void;
  submit: (rows: Row[]) => void;
  busy: boolean;
}) {
  const [r, set] = useState(initial);
  const [reading, read] = useState(false);
  const [fileError, warn] = useState("");
  function attach(file: File) {
    warn("");
    if (!file.size || file.size > 10485760)
      return warn("Tệp trống hoặc vượt 10 MB");
    const reader = new FileReader();
    read(true);
    reader.onload = () =>
      set((old) => ({
        ...old,
        filename: file.name,
        upload: String(reader.result).split(",")[1],
        detach: "",
      }));
    reader.onerror = () => warn("Không đọc được tệp");
    reader.onloadend = () => read(false);
    reader.readAsDataURL(file);
  }
  const s = schema[r.kind];
  const items = lines(r);
  const updateItems = (items: Row[]) =>
    set({ ...r, items: JSON.stringify(items) });
  function change(f: string, v: string) {
    const patch: Row = { [f]: v };
    const ref = rows.find((x) => x.id === v);
    if (ref && f === "material") patch.price = ref.price;
    if (ref && f === "project" && ref.customer) patch.customer = ref.customer;
    if (ref && f === "purchase")
      Object.assign(patch, {
        supplier: ref.supplier,
        material: ref.material,
        qty: ref.qty,
        price: ref.price,
        amount: String(total(ref)),
      });
    if (ref && f === "order")
      Object.assign(patch, {
        project: ref.project,
        customer: ref.customer,
        amount: String(total(ref)),
      });
    if (f === "status" && v === "Hoàn tất") patch.progress = "100";
    set({ ...r, ...patch });
  }
  function field(
    obj: Row,
    f: string,
    onChange: (f: string, v: string) => void,
    required = false,
  ) {
    const value = obj[f] || "";
    const options =
      refs[f] && obj === r
        ? find(rows, refs[f]).map((x) => ({
            label: x.name + " · " + x.id,
            value: x.id,
          }))
        : (f === "status" ? s.statuses : choices[f])?.map((x) => ({
            label: x,
            value: x,
          }));
    const title =
      f === "name" && r.kind === "account"
        ? "Tên đăng nhập"
        : f === "date" && r.kind === "pay"
          ? "Ngày thuộc tháng lương"
          : labels[f];
    return (
      <label key={f}>
        {title}
        {required ? " *" : ""}
        {options ? (
          <Select
            aria-label={title}
            allowClear={!required}
            value={value || undefined}
            showSearch={{ optionFilterProp: "label" }}
            options={options}
            placeholder="Chọn..."
            onChange={(v) => onChange(f, v || "")}
          />
        ) : f === "note" ? (
          <Input.TextArea
            value={value}
            onChange={(e) => onChange(f, e.target.value)}
          />
        ) : (
          <Input
            type={
              dates.includes(f)
                ? "date"
                : numbers.includes(f)
                  ? "number"
                  : f === "password"
                    ? "password"
                    : "text"
            }
            autoComplete={f === "password" ? "new-password" : "off"}
            min={numbers.includes(f) ? 0 : undefined}
            step="any"
            value={value}
            onChange={(e) => onChange(f, e.target.value)}
          />
        )}
      </label>
    );
  }
  return (
    <Drawer
      open
      size={s.fields.includes("items") ? 860 : 620}
      title={(r.id ? "Cập nhật · " : "Tạo mới · ") + s.title}
      onClose={close}
      footer={
        <div className="row">
          <Button onClick={close}>Hủy</Button>
          <Button
            loading={busy || reading}
            type="primary"
            onClick={() => submit([r])}
          >
            Lưu thông tin
          </Button>
        </div>
      }
    >
      {r.source && <p>Từ chứng từ {r.source}</p>}
      <div className="fields">
        {s.fields
          .filter((f) => f !== "items")
          .map((f) => field(r, f, change, s.required.includes(f)))}
      </div>
      {s.fields.includes("link") && (
        <div className="row">
          <label className="upload">
            Đính kèm tệp (≤ 10 MB)
            <input
              type="file"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) attach(f);
                e.target.value = "";
              }}
            />
          </label>
          {r.filename && (
            <Button
              danger
              type="text"
              onClick={() =>
                set({ ...r, filename: "", upload: "", detach: "1" })
              }
            >
              Bỏ {r.filename}
            </Button>
          )}
          {fileError}
        </div>
      )}
      {r.kind === "pay" && (
        <Button
          disabled={!r.staff || !r.date}
          onClick={() => set(payroll(rows, r))}
        >
          Tổng hợp chấm công, khoán và ứng tháng này
        </Button>
      )}
      {r.kind === "account" && (
        <p>
          Tên đăng nhập 3–40 ký tự không dấu. Mật khẩu 10–256 ký tự. Khi sửa, để
          trống để giữ mật khẩu cũ.
        </p>
      )}
      {r.items && (
        <>
          <h3>Hạng mục</h3>
          {items.map((item, i) => (
            <div key={i} className="item">
              <div className="row">
                <Select
                  placeholder="Chọn sản phẩm từ bảng giá"
                  style={{ width: 260 }}
                  showSearch={{ optionFilterProp: "label" }}
                  options={find(rows, "product").map((x) => ({
                    value: x.id,
                    label: x.name,
                  }))}
                  onChange={(v) => {
                    const p = rows.find((x) => x.id === v)!;
                    updateItems(
                      items.map((x, j) =>
                        i === j
                          ? {
                              ...x,
                              name: p.name,
                              price: p.price,
                              length: p.length,
                              width: p.width,
                              height: p.height,
                              unit: p.unit,
                              color: p.color,
                            }
                          : x,
                      ),
                    );
                  }}
                />
                <Button
                  danger
                  type="text"
                  onClick={() => updateItems(items.filter((_, j) => i !== j))}
                >
                  Xóa dòng
                </Button>
              </div>
              <div className="fields">
                {[
                  "name",
                  "room",
                  "color",
                  "unit",
                  "length",
                  "width",
                  "height",
                  "qty",
                  "price",
                ].map((f) =>
                  field(item, f, (k, v) =>
                    updateItems(
                      items.map((x, j) => (i === j ? { ...x, [k]: v } : x)),
                    ),
                  ),
                )}
              </div>
              <b>{money(lineTotal(item) || 0)}</b>
            </div>
          ))}
          <Button
            onClick={() =>
              updateItems([
                ...items,
                { name: "", unit: "Cái", qty: "1", price: "0" },
              ])
            }
          >
            + Thêm hạng mục
          </Button>
        </>
      )}
      {(r.items ||
        r.kind === "pay" ||
        (s.fields.includes("price") && s.fields.includes("qty"))) && (
        <h3 className="sum">Tổng cộng {money(total(r) || 0)}</h3>
      )}
    </Drawer>
  );
}
export function Detail({ r, rows }: { r: Row; rows: Row[] }) {
  const company = find(rows, "branch")[0];
  return (
    <div className="paper">
      <div className="row">
        <div>
          {company?.name || "Orbit"} · {company?.phone}
          <h2>{schema[r.kind].title}</h2>
          {r.id}
        </div>
        <QRCode value={r.id} size={96} />
      </div>
      <h3>{r.name}</h3>
      {r.filename && (
        <a href={"/api/file/" + r.id} download={r.filename}>
          Tải {r.filename}
        </a>
      )}
      <div className="fields">
        {schema[r.kind].fields
          .filter((f) => r[f] && f !== "items" && f !== "name")
          .map((f) => (
            <div key={f}>
              {labels[f]} ·{" "}
              {refs[f] ? (
                rows.find((x) => x.id === r[f])?.name || r[f]
              ) : f === "link" && /^https?:\/\//.test(r[f]) ? (
                <a href={r[f]} target="_blank" rel="noreferrer">
                  Mở tài liệu
                </a>
              ) : (
                r[f]
              )}
            </div>
          ))}
      </div>
      {r.items && (
        <table>
          <thead>
            <tr>
              {["Hạng mục", "Kích thước", "SL", "Đơn giá", "Thành tiền"].map(
                (f) => (
                  <th key={f}>{f}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {lines(r).map((x, i) => (
              <tr key={i}>
                <td>{[x.room, x.name, x.color].filter(Boolean).join(" · ")}</td>
                <td>
                  {[x.length, x.width, x.height].filter(Number).join(" × ")}
                </td>
                <td>
                  {x.qty} {x.unit}
                </td>
                <td>{money(+x.price)}</td>
                <td>{money(lineTotal(x))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {(r.items || total(r) !== 0) && <h3>Tổng cộng {money(total(r))}</h3>}
      {r.kind === "customer" &&
        rows
          .filter((x) => x.customer === r.id)
          .map((x) => (
            <p key={x.id}>
              {schema[x.kind].title} · {x.name} · {x.status}
            </p>
          ))}
      <small>Ngày in {today()}</small>
    </div>
  );
}
