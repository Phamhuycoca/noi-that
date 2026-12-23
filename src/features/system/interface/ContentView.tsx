import { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Carousel,
  Collapse,
  Descriptions,
  Divider,
  Statistic,
  Steps,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ContentKind, ContentMap, Shot } from "./content";
import { imageUrl } from "./api";

export const IMAGE_HEIGHT = 240;

function ImageBox({
  shot,
  height,
  fit = "cover",
}: {
  shot: Shot;
  height: number;
  fit?: "cover" | "contain";
}) {
  const [failed, setFailed] = useState(false);
  if (!shot.image || failed)
    return (
      <div className="content-image-empty" style={{ height }}>
        {shot.alt || "Chưa có ảnh"}
      </div>
    );
  return (
    <img
      className="content-image"
      src={imageUrl(shot.image)}
      alt={shot.alt}
      style={{ height, objectFit: fit }}
      onError={() => setFailed(true)}
    />
  );
}
// Phone and mail links stay in the page; web links open a separate tab.
const linkProps = (link: string) =>
  /^https?:/i.test(link)
    ? { href: link, target: "_blank", rel: "noopener noreferrer" }
    : link
      ? { href: link }
      : {};

type ViewProps = {
  [K in ContentKind]: { kind: K; content: ContentMap[K] };
}[ContentKind] & {
  height?: number;
  // On the canvas nothing should move by itself.
  still?: boolean;
};
export function ContentView(props: ViewProps) {
  const height = props.height ?? IMAGE_HEIGHT;
  switch (props.kind) {
    case "Heading": {
      const { text, level, align } = props.content;
      return (
        <Typography.Title
          level={level}
          className="content-heading"
          style={{ textAlign: align }}
        >
          {text}
        </Typography.Title>
      );
    }
    case "Paragraph":
      return (
        <div
          className="content-text"
          style={{ textAlign: props.content.align }}
        >
          {props.content.text}
        </div>
      );
    case "Notice":
      return (
        <Alert
          showIcon
          type={props.content.tone}
          title={props.content.title}
          description={
            props.content.text ? (
              <div className="content-text">{props.content.text}</div>
            ) : undefined
          }
        />
      );
    case "Tags":
      return (
        <div className="content-tags">
          {props.content.items.map((item, index) => (
            <Tag key={index} color={props.content.color}>
              {item}
            </Tag>
          ))}
        </div>
      );
    case "Picture":
      return (
        <ImageBox
          key={props.content.image}
          shot={props.content}
          height={height}
          fit={props.content.fit}
        />
      );
    case "Gallery":
      return props.content.images.length ? (
        <Carousel
          className="content-gallery"
          arrows
          autoplay={props.content.autoplay && !props.still}
        >
          {props.content.images.map((shot, index) => (
            <ImageBox key={index + shot.image} shot={shot} height={height} />
          ))}
        </Carousel>
      ) : (
        <ImageBox shot={{ image: "", alt: "" }} height={height} />
      );
    case "Product": {
      const { name, price, text, link } = props.content;
      return (
        <Card
          className="content-product"
          cover={
            <ImageBox
              key={props.content.image}
              shot={props.content}
              height={height}
            />
          }
        >
          <h3>{name}</h3>
          {price && <div className="content-price">{price}</div>}
          {text && <div className="content-text">{text}</div>}
          {link && (
            <a {...linkProps(link)} aria-label={`Xem chi tiết: ${name}`}>
              Xem chi tiết
            </a>
          )}
        </Card>
      );
    }
    case "DataTable":
      return (
        <Table
          size="middle"
          pagination={false}
          scroll={{ x: "max-content" }}
          rowKey="key"
          columns={props.content.columns.map((title, index) => ({
            title,
            key: index,
            dataIndex: ["cells", index],
          }))}
          dataSource={props.content.rows.map((cells, key) => ({ key, cells }))}
        />
      );
    case "Specs":
      return (
        <Descriptions
          bordered
          size="small"
          column={1}
          items={props.content.items.map((item, key) => ({
            key,
            label: item.label,
            children: item.value,
          }))}
        />
      );
    case "Metric":
      return (
        <Statistic
          title={props.content.label}
          value={props.content.value}
          // Shown exactly as typed; a phone number must not gain separators.
          formatter={(value) => value}
          suffix={props.content.unit || undefined}
        />
      );
    case "Process": {
      const { steps, current } = props.content;
      return (
        <Steps
          // No step is highlighted when none is chosen.
          current={current ?? -1}
          items={steps.map((step) => ({
            title: step.title,
            content: step.text || undefined,
            ...(current === null ? { status: "wait" as const } : {}),
          }))}
        />
      );
    }
    case "Faq":
      return (
        <Collapse
          defaultActiveKey={[0]}
          items={props.content.items.map((item, key) => ({
            key,
            label: item.question,
            children: <div className="content-text">{item.answer}</div>,
          }))}
        />
      );
    case "LinkButton": {
      const { text, link, primary, align } = props.content;
      return (
        <div style={{ textAlign: align }}>
          <Button type={primary ? "primary" : "default"} {...linkProps(link)}>
            {text}
          </Button>
        </div>
      );
    }
    case "Line":
      return <Divider>{props.content.text || undefined}</Divider>;
  }
}
