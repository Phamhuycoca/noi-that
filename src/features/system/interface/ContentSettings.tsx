import { useId, useRef, useState, type ReactNode } from "react";
import { Button, Input, Select, Switch } from "antd";
import { LoadingOutlined } from "@ant-design/icons";
import {
  limits,
  LONG_TEXT,
  safeLink,
  SHORT_TEXT,
  tagColors,
  type Align,
  type ContentKind,
  type ContentMap,
  type Shot,
} from "./content";
import { imageRules, uploadImage } from "./api";

function TextRow({
  label,
  value,
  onChange,
  long = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  long?: boolean;
}) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      {long ? (
        <Input.TextArea
          id={id}
          rows={4}
          value={value}
          maxLength={LONG_TEXT}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input
          id={id}
          value={value}
          maxLength={SHORT_TEXT}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </>
  );
}
function ChoiceRow<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <Select id={id} value={value} options={options} onChange={onChange} />
    </>
  );
}
function SwitchRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="interface-setting-row">
      <label htmlFor={id}>{label}</label>
      <Switch id={id} checked={value} onChange={onChange} />
    </div>
  );
}
const AlignRow = (props: {
  value: Align;
  onChange: (value: Align) => void;
}) => (
  <ChoiceRow
    label="Căn lề"
    options={[
      { value: "left", label: "Trái" },
      { value: "center", label: "Giữa" },
      { value: "right", label: "Phải" },
    ]}
    {...props}
  />
);
function LinkRow({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  // A refused link stays visible here, while the configuration has no link:
  // keeping the old one would send customers to an address thought replaced.
  const [refused, setRefused] = useState<string>();
  return (
    <>
      <label htmlFor={id}>Link</label>
      <Input
        id={id}
        value={refused ?? value}
        placeholder="https://… hoặc tel:0901234567"
        status={refused === undefined ? undefined : "error"}
        onChange={(event) => {
          const typed = event.target.value.trim();
          // Phone numbers are usually written with spaces or dots.
          const next = /^tel:/i.test(typed)
            ? typed.replace(/[\s.()-]/g, "")
            : typed;
          const safe = safeLink(next);
          setRefused(safe ? undefined : event.target.value);
          onChange(safe ? next : "");
        }}
      />
      {refused !== undefined && (
        <p className="interface-error" role="alert">
          Link phải bắt đầu bằng https://, http://, tel: hoặc mailto: và không
          có khoảng trắng. Hiện chưa có link.
        </p>
      )}
    </>
  );
}
// While names are retyped there are briefly fewer columns; the cells of the
// table as it was before typing are kept until the field is left.
function ColumnsRow({
  content,
  onChange,
}: {
  content: ContentMap["DataTable"];
  onChange: (content: ContentMap["DataTable"]) => void;
}) {
  const before = useRef<string[][]>(undefined);
  return (
    <div onBlur={() => (before.current = undefined)}>
      <LinesRow
        rows={2}
        label="Tên cột (cách nhau bằng dấu |)"
        value={content.columns.join(" | ")}
        dropped={(value) =>
          over(cells(value.replaceAll("\n", " ")).length, limits.columns, "cột")
        }
        onChange={(value) => {
          before.current ??= content.rows;
          const columns = cells(value.replaceAll("\n", " ")).slice(
            0,
            limits.columns,
          );
          onChange({
            columns,
            rows: before.current.map((row) => fitRow(row, columns.length)),
          });
        }}
      />
    </div>
  );
}
// Keeps what is being typed until the field is left, then shows the stored value.
function LinesRow({
  label,
  value,
  onChange,
  rows = 4,
  dropped,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  // Says what of the typed text does not fit, or nothing.
  dropped?: (value: string) => string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string>();
  const [notice, setNotice] = useState("");
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <Input.TextArea
        id={id}
        rows={rows}
        value={draft ?? value}
        onBlur={() => setDraft(undefined)}
        onChange={(event) => {
          setDraft(event.target.value);
          setNotice(dropped?.(event.target.value) ?? "");
          onChange(event.target.value);
        }}
      />
      {notice && (
        <p className="interface-notice" role="status">
          {notice}
        </p>
      )}
    </>
  );
}
function ImageRow({
  shot,
  suffix = "",
  onImage,
  onAlt,
  onBusy,
}: {
  shot: Shot;
  suffix?: string;
  onImage: (image: string) => void;
  onAlt: (alt: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    onBusy?.(true);
    setError(undefined);
    try {
      onImage(await uploadImage(file));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : imageRules);
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }
  return (
    <>
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <label htmlFor={id} hidden>
        Chọn tệp ảnh{suffix}
      </label>
      <Button
        // After a quick upload antd can leave the shrunken spinner behind;
        // unhidden, it would stay part of the button's spoken name.
        loading={busy && { icon: <LoadingOutlined spin aria-hidden /> }}
        onClick={() => input.current?.click()}
      >
        {shot.image ? "Đổi ảnh" : "Tải ảnh lên"}
        {suffix}
      </Button>
      {error && (
        <p className="interface-error" role="alert">
          {error}
        </p>
      )}
      <TextRow label={`Mô tả ảnh${suffix}`} value={shot.alt} onChange={onAlt} />
    </>
  );
}
const ImageNote = () => (
  <p className="interface-help">
    Ảnh tải lên có thể xem được bằng link. Không dùng ảnh riêng tư. {imageRules}
  </p>
);
type Update<T> = (edit: (current: T) => T) => void;

// Edits one entry of a list held under `field`, always starting from the latest value.
function ListRows<T extends object>({
  noun,
  items,
  max,
  blank,
  write,
  render,
}: {
  noun: string;
  items: T[];
  max: number;
  blank: T;
  write: Update<T[]>;
  render: (
    item: T,
    set: (values: Partial<T>) => void,
    index: number,
    hold: (busy: boolean) => void,
  ) => ReactNode;
}) {
  // An upload finishes into its position, so positions must not shift meanwhile.
  const [uploads, setUploads] = useState(0);
  const hold = (busy: boolean) =>
    setUploads((count) => count + (busy ? 1 : -1));
  return (
    <>
      {items.map((item, index) => (
        <div className="interface-list-item" key={index}>
          {render(
            item,
            (values) =>
              write((current) =>
                current.map((entry, at) =>
                  at === index ? { ...entry, ...values } : entry,
                ),
              ),
            index,
            hold,
          )}
          <Button
            size="small"
            danger
            disabled={uploads > 0}
            aria-label={`Xóa ${noun} ${index + 1}`}
            onClick={() =>
              write((current) => current.filter((_, at) => at !== index))
            }
          >
            Xóa
          </Button>
        </div>
      ))}
      <Button
        disabled={items.length >= max}
        onClick={() => write((current) => [...current, { ...blank }])}
      >
        Thêm {noun}
      </Button>
    </>
  );
}
const over = (count: number, max: number, noun: string) =>
  count > max
    ? `Chỉ giữ ${max} ${noun} đầu, đã bỏ ${count - max} ${noun}. `
    : "";
const filled = (value: string) =>
  value.split("\n").filter((line) => line.trim());
const cells = (line: string) =>
  line.split(/[|\t]/).map((cell) => cell.trim().slice(0, SHORT_TEXT));
const fitRow = (row: string[], columns: number) =>
  Array.from({ length: columns }, (_, index) => row[index] ?? "");

type Editors = {
  [K in ContentKind]: (props: {
    content: ContentMap[K];
    set: (values: Partial<ContentMap[K]>) => void;
    update: Update<ContentMap[K]>;
  }) => ReactNode;
};
const editors: Editors = {
  Heading: ({ content, set }) => (
    <>
      <TextRow
        label="Nội dung chữ"
        value={content.text}
        onChange={(text) => set({ text })}
      />
      <ChoiceRow
        label="Cỡ tiêu đề"
        value={content.level}
        options={[
          { value: 1, label: "Lớn" },
          { value: 2, label: "Vừa" },
          { value: 3, label: "Nhỏ" },
        ]}
        onChange={(level) => set({ level })}
      />
      <AlignRow value={content.align} onChange={(align) => set({ align })} />
    </>
  ),
  Paragraph: ({ content, set }) => (
    <>
      <TextRow
        long
        label="Nội dung chữ"
        value={content.text}
        onChange={(text) => set({ text })}
      />
      <AlignRow value={content.align} onChange={(align) => set({ align })} />
    </>
  ),
  Notice: ({ content, set }) => (
    <>
      <TextRow
        label="Tiêu đề thông báo"
        value={content.title}
        onChange={(title) => set({ title })}
      />
      <TextRow
        long
        label="Mô tả"
        value={content.text}
        onChange={(text) => set({ text })}
      />
      <ChoiceRow
        label="Loại"
        value={content.tone}
        options={[
          { value: "info", label: "Thông tin" },
          { value: "success", label: "Thành công" },
          { value: "warning", label: "Cảnh báo" },
          { value: "error", label: "Lỗi" },
        ]}
        onChange={(tone) => set({ tone })}
      />
    </>
  ),
  Tags: ({ content, set }) => (
    <>
      <LinesRow
        label="Nhãn (mỗi dòng một nhãn)"
        value={content.items.join("\n")}
        dropped={(value) => over(filled(value).length, limits.tags, "nhãn")}
        onChange={(value) =>
          set({
            items: value
              .split("\n")
              .map((item) => item.trim().slice(0, SHORT_TEXT))
              .filter(Boolean)
              .slice(0, limits.tags),
          })
        }
      />
      <ChoiceRow
        label="Màu"
        value={content.color}
        options={tagColors.map((value, index) => ({
          value,
          label: ["Xám", "Xanh dương", "Xanh lá", "Vàng", "Cam", "Đỏ", "Tím"][
            index
          ],
        }))}
        onChange={(color) => set({ color })}
      />
    </>
  ),
  Picture: ({ content, set }) => (
    <>
      <ImageRow
        shot={content}
        onImage={(image) => set({ image })}
        onAlt={(alt) => set({ alt })}
      />
      <ChoiceRow
        label="Cách hiện ảnh"
        value={content.fit}
        options={[
          { value: "cover", label: "Lấp đầy khung" },
          { value: "contain", label: "Hiện trọn ảnh" },
        ]}
        onChange={(fit) => set({ fit })}
      />
      <ImageNote />
    </>
  ),
  Gallery: ({ content, set, update }) => (
    <>
      <ListRows
        noun="ảnh"
        items={content.images}
        max={limits.images}
        blank={{ image: "", alt: "" }}
        write={(edit) =>
          update((current) => ({ ...current, images: edit(current.images) }))
        }
        render={(shot, change, index, hold) => (
          <ImageRow
            shot={shot}
            suffix={` ${index + 1}`}
            onImage={(image) => change({ image })}
            onAlt={(alt) => change({ alt })}
            onBusy={hold}
          />
        )}
      />
      <SwitchRow
        label="Tự chạy"
        value={content.autoplay}
        onChange={(autoplay) => set({ autoplay })}
      />
      <ImageNote />
    </>
  ),
  Product: ({ content, set }) => (
    <>
      <ImageRow
        shot={content}
        onImage={(image) => set({ image })}
        onAlt={(alt) => set({ alt })}
      />
      <TextRow
        label="Tên sản phẩm"
        value={content.name}
        onChange={(name) => set({ name })}
      />
      <TextRow
        label="Giá"
        value={content.price}
        onChange={(price) => set({ price })}
      />
      <TextRow
        long
        label="Mô tả"
        value={content.text}
        onChange={(text) => set({ text })}
      />
      <LinkRow value={content.link} onChange={(link) => set({ link })} />
      <ImageNote />
    </>
  ),
  DataTable: ({ content, update }) => (
    <>
      <ColumnsRow content={content} onChange={(next) => update(() => next)} />
      <LinesRow
        rows={6}
        label="Các hàng (mỗi dòng một hàng)"
        value={content.rows.map((row) => row.join(" | ")).join("\n")}
        dropped={(value) =>
          over(filled(value).length, limits.rows, "hàng") +
          (filled(value).some(
            (line) => cells(line).length > content.columns.length,
          )
            ? `Có hàng có nhiều ô hơn số cột (${content.columns.length}), phần dư bị bỏ. Thêm tên cột trước.`
            : "")
        }
        onChange={(value) =>
          update((current) => ({
            ...current,
            rows: filled(value)
              .slice(0, limits.rows)
              .map((line) => fitRow(cells(line), current.columns.length)),
          }))
        }
      />
      <p className="interface-help">
        Các ô cách nhau bằng dấu |. Có thể dán thẳng từ Excel.
      </p>
    </>
  ),
  Specs: ({ content, update }) => (
    <ListRows
      noun="thông số"
      items={content.items}
      max={limits.specs}
      blank={{ label: "", value: "" }}
      write={(edit) => update((current) => ({ items: edit(current.items) }))}
      render={(item, change, index) => (
        <>
          <TextRow
            label={`Tên thông số ${index + 1}`}
            value={item.label}
            onChange={(label) => change({ label })}
          />
          <TextRow
            label={`Giá trị ${index + 1}`}
            value={item.value}
            onChange={(value) => change({ value })}
          />
        </>
      )}
    />
  ),
  Metric: ({ content, set }) => (
    <>
      <TextRow
        label="Tên số liệu"
        value={content.label}
        onChange={(label) => set({ label })}
      />
      <TextRow
        label="Giá trị"
        value={content.value}
        onChange={(value) => set({ value })}
      />
      <TextRow
        label="Đơn vị"
        value={content.unit}
        onChange={(unit) => set({ unit })}
      />
    </>
  ),
  Process: ({ content, set, update }) => (
    <>
      <ListRows
        noun="bước"
        items={content.steps}
        max={limits.steps}
        blank={{ title: "", text: "" }}
        write={(edit) =>
          update((current) => {
            const steps = edit(current.steps);
            return {
              steps,
              current:
                current.current !== null && current.current < steps.length
                  ? current.current
                  : null,
            };
          })
        }
        render={(item, change, index) => (
          <>
            <TextRow
              label={`Tên bước ${index + 1}`}
              value={item.title}
              onChange={(title) => change({ title })}
            />
            <TextRow
              long
              label={`Mô tả bước ${index + 1}`}
              value={item.text}
              onChange={(text) => change({ text })}
            />
          </>
        )}
      />
      <ChoiceRow
        label="Bước hiện tại"
        value={content.current ?? -1}
        options={[
          { value: -1, label: "Không đánh dấu" },
          ...content.steps.map((step, value) => ({
            value,
            label: `${value + 1}. ${step.title}`,
          })),
        ]}
        onChange={(value) => set({ current: value < 0 ? null : value })}
      />
    </>
  ),
  Faq: ({ content, update }) => (
    <ListRows
      noun="câu hỏi"
      items={content.items}
      max={limits.faq}
      blank={{ question: "", answer: "" }}
      write={(edit) => update((current) => ({ items: edit(current.items) }))}
      render={(item, change, index) => (
        <>
          <TextRow
            label={`Câu hỏi ${index + 1}`}
            value={item.question}
            onChange={(question) => change({ question })}
          />
          <TextRow
            long
            label={`Trả lời ${index + 1}`}
            value={item.answer}
            onChange={(answer) => change({ answer })}
          />
        </>
      )}
    />
  ),
  LinkButton: ({ content, set }) => (
    <>
      <TextRow
        label="Chữ trên nút"
        value={content.text}
        onChange={(text) => set({ text })}
      />
      <LinkRow value={content.link} onChange={(link) => set({ link })} />
      <SwitchRow
        label="Nút nổi bật"
        value={content.primary}
        onChange={(primary) => set({ primary })}
      />
      <AlignRow value={content.align} onChange={(align) => set({ align })} />
    </>
  ),
  Line: ({ content, set }) => (
    <TextRow
      label="Chữ giữa đường kẻ"
      value={content.text}
      onChange={(text) => set({ text })}
    />
  ),
};

export function ContentSettings<K extends ContentKind>({
  kind,
  content,
  update,
}: {
  kind: K;
  content: ContentMap[K];
  // Receives an edit, not a value: an upload may finish after other changes.
  update: Update<ContentMap[K]>;
}) {
  const Fields = editors[kind] as Editors[K];
  return Fields({
    content,
    update,
    set: (values) => update((current) => ({ ...current, ...values })),
  });
}
