import type { ReactNode } from "react";
import { ResourceWidget } from "@designable-next/react";
import { Button } from "antd";
import {
  AlignLeftOutlined,
  AppstoreOutlined,
  BarsOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  ClockCircleOutlined,
  DashboardOutlined,
  EditOutlined,
  FileTextOutlined,
  FontSizeOutlined,
  IdcardOutlined,
  InfoCircleOutlined,
  LineOutlined,
  LinkOutlined,
  LockOutlined,
  NumberOutlined,
  OrderedListOutlined,
  PictureOutlined,
  PlusOutlined,
  ProfileOutlined,
  QuestionCircleOutlined,
  SelectOutlined,
  SlidersOutlined,
  StarOutlined,
  SwapOutlined,
  SwitcherOutlined,
  TableOutlined,
  TagsOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { allFields, components } from "../model";
import { contentKinds } from "../content";
import type { LibraryItem } from "../library";
import {
  paletteSource,
  templateSource,
  widgetName,
  type Source,
  type WidgetKind,
} from "./engine";

const icons: Record<WidgetKind, ReactNode> = {
  Heading: <FontSizeOutlined />,
  Paragraph: <AlignLeftOutlined />,
  Notice: <InfoCircleOutlined />,
  Tags: <TagsOutlined />,
  Picture: <PictureOutlined />,
  Gallery: <SwitcherOutlined />,
  Product: <IdcardOutlined />,
  DataTable: <TableOutlined />,
  Specs: <ProfileOutlined />,
  Metric: <DashboardOutlined />,
  Process: <OrderedListOutlined />,
  Faq: <QuestionCircleOutlined />,
  LinkButton: <LinkOutlined />,
  Line: <LineOutlined />,
  Input: <EditOutlined />,
  TextArea: <FileTextOutlined />,
  Password: <LockOutlined />,
  NumberPicker: <NumberOutlined />,
  Select: <SelectOutlined />,
  DatePicker: <CalendarOutlined />,
  TimePicker: <ClockCircleOutlined />,
  Switch: <SwapOutlined />,
  Checkbox: <CheckSquareOutlined />,
  Radio: <UnorderedListOutlined />,
  CheckboxGroup: <BarsOutlined />,
  Slider: <SlidersOutlined />,
  Rate: <StarOutlined />,
};
const widgetGroups = (
  [
    ["Nội dung", Object.keys(contentKinds)],
    ["Nhập liệu", Object.keys(components)],
  ] as [string, WidgetKind[]][]
).map(([title, kinds]) => {
  const sources = kinds.map(paletteSource);
  return {
    title,
    sources,
    kinds: new Map(sources.map((source, index) => [source.node, kinds[index]])),
  };
});
const templateSources = new WeakMap<LibraryItem, Source>();
function sourceOf(item: LibraryItem) {
  const known = templateSources.get(item);
  if (known) return known;
  const source = templateSource(item.id, item.config.title);
  templateSources.set(item, source);
  return source;
}

function PaletteItem({
  source,
  name,
  icon,
  note,
  add,
}: {
  source: Source;
  name: string;
  icon: ReactNode;
  note?: string;
  add: () => void;
}) {
  return (
    <div className="interface-palette-item">
      {/* The + button does the same from the keyboard. */}
      <button
        type="button"
        className="interface-drag"
        tabIndex={-1}
        aria-label={`Kéo ${name}`}
        data-designer-source-id={source.node.id}
      >
        {icon}
        <span>{source.title}</span>
        {note && <small>{note}</small>}
      </button>
      <Button
        type="text"
        size="small"
        icon={<PlusOutlined />}
        aria-label={`Thêm ${name}`}
        onClick={add}
      />
    </div>
  );
}
export function Palette({
  templates,
  add,
  addTemplate,
}: {
  templates: LibraryItem[];
  add: (kind: WidgetKind) => void;
  addTemplate: (template: LibraryItem) => void;
}) {
  return (
    <div className="interface-palette">
      {widgetGroups.map(({ title, sources, kinds }) => (
        <ResourceWidget key={title} title={title} sources={[sources]}>
          {(source) => {
            const kind = kinds.get(source.node!)!;
            return (
              <PaletteItem
                key={kind}
                source={source as Source}
                name={widgetName(kind)}
                icon={icons[kind]}
                add={() => add(kind)}
              />
            );
          }}
        </ResourceWidget>
      ))}
      {templates.length > 0 && (
        <ResourceWidget
          title="Component đã lưu"
          sources={[templates.map(sourceOf)]}
        >
          {(source) => {
            const item = templates.find(
              (entry) => sourceOf(entry).node === source.node,
            )!;
            return (
              <PaletteItem
                key={item.id}
                source={source as Source}
                name={`component ${item.config.title}`}
                icon={<AppstoreOutlined />}
                note={`${allFields(item.config).length} widget`}
                add={() => addTemplate(item)}
              />
            );
          }}
        </ResourceWidget>
      )}
      <p className="interface-help">
        {templates.length
          ? "Kéo vào vùng thiết kế, hoặc bấm + để thêm vào cuối."
          : "Kéo vào vùng thiết kế, hoặc bấm + để thêm vào cuối. Component bạn lưu sẽ hiện ở đây."}
      </p>
    </div>
  );
}
