import { useState } from "react";
import { Button, Input, InputNumber, Select, Switch, Tag } from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CopyOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import {
  allFields,
  fieldLabel,
  fieldSpan,
  hasOptions,
  isBlock,
  isContent,
  kindName,
  MAX_HEIGHT,
  MIN_HEIGHT,
  minSpan,
  validName,
  type ContentField,
  type DesignerBlock,
  type DesignerConfig,
  type DesignerField,
  type DesignerItem,
  type InputField,
} from "./model";
import { ContentSettings } from "./ContentSettings";

export type ItemActions = {
  move: (offset: number) => void;
  duplicate: () => void;
  remove: () => void;
};
export type ContentEdit = (
  content: ContentField["content"],
) => ContentField["content"];
// Remounted per widget, so half-typed text never moves to another one.
function ContentPanel({
  field,
  update,
}: {
  field: ContentField;
  update: (id: string, edit: ContentEdit) => void;
}) {
  return (
    <ContentSettings
      key={field.id}
      kind={field.kind}
      content={field.content}
      update={(edit) => update(field.id, edit as ContentEdit)}
    />
  );
}
function spanOptions(
  item: Parameters<typeof fieldSpan>[0],
  columns: DesignerConfig["columns"],
) {
  const first = Math.min(minSpan(columns), fieldSpan(item, columns));
  return Array.from({ length: columns - first + 1 }, (_, i) => ({
    value: first + i,
    label: `${first + i} / ${columns} cột`,
  }));
}
// The bar of buttons for whoever does not use the mouse on the canvas.
function ItemBar({
  name,
  index,
  count,
  actions,
}: {
  name: string;
  index: number;
  count: number;
  actions: ItemActions;
}) {
  return (
    <div className="interface-item-bar">
      <Button
        size="small"
        disabled={index === 0}
        aria-label={`Đưa ${name} lên`}
        title="Đưa lên (Alt + ↑)"
        icon={<ArrowUpOutlined />}
        onClick={() => actions.move(-1)}
      />
      <Button
        size="small"
        disabled={index === count - 1}
        aria-label={`Đưa ${name} xuống`}
        title="Đưa xuống (Alt + ↓)"
        icon={<ArrowDownOutlined />}
        onClick={() => actions.move(1)}
      />
      <Button
        size="small"
        aria-label={`Nhân bản ${name}`}
        title="Nhân bản (Ctrl + D)"
        icon={<CopyOutlined />}
        onClick={actions.duplicate}
      />
      <Button
        size="small"
        danger
        aria-label={`Xóa ${name}`}
        title="Xóa (Delete)"
        icon={<DeleteOutlined />}
        onClick={actions.remove}
      />
    </div>
  );
}
export function Settings({
  config,
  item,
  isComponent,
  actions,
  change,
  patchItem,
  updateContent,
  saveAsComponent,
  warn,
}: {
  config: DesignerConfig;
  item?: DesignerItem;
  isComponent: boolean;
  actions: ItemActions;
  change: (config: DesignerConfig) => void;
  patchItem: (
    id: string,
    values: Partial<InputField> | Pick<DesignerBlock, "title">,
  ) => void;
  updateContent: (id: string, edit: ContentEdit) => void;
  saveAsComponent: (field: DesignerField) => void;
  warn: (text: string) => void;
}) {
  const [inner, setInner] = useState<string>();
  const block = item && isBlock(item) ? item : undefined;
  const field = item && !isBlock(item) ? item : undefined;
  const blockContents = block?.fields.filter(isContent) ?? [];
  const innerContent =
    blockContents.find((entry) => entry.id === inner) ?? blockContents[0];
  const patch = (values: Partial<InputField>) => {
    if (item) patchItem(item.id, values);
  };
  return (
    <div className="interface-settings">
      <h3>{block ? "Thuộc tính khối" : "Thuộc tính widget"}</h3>
      {item && (
        <ItemBar
          name={block ? `khối ${block.title}` : fieldLabel(field!)}
          index={config.fields.indexOf(item)}
          count={config.fields.length}
          actions={actions}
        />
      )}
      {block ? (
        <>
          <Tag color="purple">{block.fields.length} widget</Tag>
          <label htmlFor="interface-block-title">
            Tên khối (hiện trên biểu mẫu)
          </label>
          <Input
            id="interface-block-title"
            value={block.title}
            maxLength={120}
            onChange={(e) => patchItem(block.id, { title: e.target.value })}
          />
          <div className="interface-setting-row">
            <label htmlFor="interface-block-width">Chiếm toàn bộ hàng</label>
            <Switch
              id="interface-block-width"
              checked={block.fullWidth}
              onChange={(fullWidth) =>
                patch({ fullWidth, columnSpan: undefined })
              }
            />
          </div>
          <label htmlFor="interface-block-span">Chiều rộng khối (số cột)</label>
          <Select
            id="interface-block-span"
            value={fieldSpan(block, config.columns)}
            options={spanOptions(block, config.columns)}
            onChange={(columnSpan) => patch({ columnSpan, fullWidth: false })}
          />
          {innerContent && (
            <>
              <h3>Nội dung trong khối</h3>
              <label htmlFor="interface-inner">Widget cần sửa</label>
              <Select
                id="interface-inner"
                value={innerContent.id}
                options={blockContents.map((item, index) => ({
                  value: item.id,
                  label: `${index + 1}. ${kindName(item.kind)}: ${fieldLabel(item)}`,
                }))}
                onChange={setInner}
              />
              <ContentPanel field={innerContent} update={updateContent} />
            </>
          )}
          <p className="interface-help">
            {innerContent
              ? "Muốn đổi kích thước, thứ tự hoặc ô nhập liệu, hãy sửa trong màn hình component rồi thêm lại khối."
              : "Sửa widget trong màn hình component rồi thêm lại khối."}
          </p>
        </>
      ) : field ? (
        <>
          <Tag>{kindName(field.kind)}</Tag>
          <Button onClick={() => saveAsComponent(field)}>
            Lưu trường thành component
          </Button>
          {isContent(field) ? (
            <ContentPanel field={field} update={updateContent} />
          ) : (
            <>
              <label htmlFor="interface-field-title">Nhãn hiển thị</label>
              <Input
                id="interface-field-title"
                value={field.title}
                maxLength={120}
                onChange={(e) => patch({ title: e.target.value })}
              />
              <label htmlFor="interface-field-name">Tên trường dữ liệu</label>
              <Input
                key={field.id + field.name}
                id="interface-field-name"
                defaultValue={field.name}
                maxLength={64}
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (name === field.name) return;
                  if (
                    !validName(name) ||
                    allFields(config).some(
                      (f) =>
                        !isContent(f) && f.id !== field.id && f.name === name,
                    )
                  ) {
                    warn(
                      "Tên phải duy nhất, bắt đầu bằng chữ, chỉ chứa chữ không dấu, số và dấu gạch dưới.",
                    );
                    e.target.value = field.name;
                    return;
                  }
                  patch({ name });
                }}
              />
              <label htmlFor="interface-placeholder">Gợi ý nhập liệu</label>
              <Input
                id="interface-placeholder"
                value={field.placeholder}
                maxLength={300}
                onChange={(e) => patch({ placeholder: e.target.value })}
              />
              <div className="interface-setting-row">
                <label htmlFor="interface-required">Bắt buộc</label>
                <Switch
                  id="interface-required"
                  checked={field.required}
                  onChange={(required) => patch({ required })}
                />
              </div>
            </>
          )}
          <div className="interface-setting-row">
            <label htmlFor="interface-width">Chiếm toàn bộ hàng</label>
            <Switch
              id="interface-width"
              checked={field.fullWidth}
              onChange={(fullWidth) =>
                patch({ fullWidth, columnSpan: undefined })
              }
            />
          </div>
          <label htmlFor="interface-span">Chiều rộng widget (số cột)</label>
          <Select
            id="interface-span"
            value={fieldSpan(field, config.columns)}
            options={spanOptions(field, config.columns)}
            onChange={(columnSpan) => patch({ columnSpan, fullWidth: false })}
          />
          <label htmlFor="interface-field-height">Chiều cao widget (px)</label>
          <InputNumber
            id="interface-field-height"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            precision={0}
            value={field.height ?? null}
            placeholder="Tự động"
            onChange={(height) => patch({ height: height ?? undefined })}
          />
          <Button
            disabled={field.height === undefined}
            onClick={() => patch({ height: undefined })}
          >
            Chiều cao tự động
          </Button>
          {!isContent(field) && hasOptions(field.kind) && (
            <>
              <label htmlFor="interface-options">
                Lựa chọn (mỗi dòng một giá trị)
              </label>
              <Input.TextArea
                id="interface-options"
                rows={5}
                value={field.options.join("\n")}
                onChange={(e) =>
                  patch({
                    options: e.target.value
                      .split("\n")
                      .slice(0, 100)
                      .map((s) => s.slice(0, 200)),
                  })
                }
              />
            </>
          )}
        </>
      ) : (
        <p className="interface-help">
          {isComponent ? "Chọn một widget" : "Chọn một widget hoặc khối"} trong
          vùng thiết kế để chỉnh sửa.
        </p>
      )}
      <h3>Cấu hình biểu mẫu</h3>
      <label htmlFor="interface-width-px">Chiều rộng giao diện (px)</label>
      <InputNumber
        id="interface-width-px"
        min={240}
        max={1920}
        precision={0}
        value={config.canvasSize?.width}
        placeholder="Tự động"
        onChange={(width) => {
          if (width !== null)
            change({
              ...config,
              canvasSize: {
                width,
                height: config.canvasSize?.height ?? 420,
              },
            });
        }}
      />
      <label htmlFor="interface-height-px">Chiều cao tối thiểu (px)</label>
      <InputNumber
        id="interface-height-px"
        min={240}
        max={1600}
        precision={0}
        value={config.canvasSize?.height ?? 420}
        onChange={(height) => {
          if (height !== null)
            change({
              ...config,
              canvasSize: {
                width: config.canvasSize?.width ?? 600,
                height,
              },
            });
        }}
      />
      <Button
        disabled={!config.canvasSize}
        onClick={() => change({ ...config, canvasSize: undefined })}
      >
        Kích thước tự động
      </Button>
      <label htmlFor="interface-title">Tên biểu mẫu</label>
      <Input
        id="interface-title"
        maxLength={120}
        value={config.title}
        onChange={(e) => change({ ...config, title: e.target.value })}
      />
      {!isComponent && (
        <>
          <label htmlFor="interface-columns">Số cột</label>
          <Select
            id="interface-columns"
            value={config.columns}
            options={[1, 2, 3].map((value) => ({
              value,
              label: `${value} cột`,
            }))}
            onChange={(columns) => change({ ...config, columns })}
          />
        </>
      )}
    </div>
  );
}
