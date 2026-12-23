import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Button } from "antd";
import {
  HolderOutlined,
  DeleteOutlined,
  CopyOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
} from "@ant-design/icons";

export type CardActions = {
  select: () => void;
  remove: () => void;
  duplicate: () => void;
  move: (offset: number) => void;
  first: boolean;
  last: boolean;
};
// Shared header of widget and block cards on the canvas.
export function CardBar({
  name,
  title,
  drag,
  select,
  remove,
  duplicate,
  move,
  first,
  last,
}: CardActions & {
  name: string;
  title: ReactNode;
  drag: ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  return (
    <div className="interface-field-bar">
      <button
        className="interface-drag"
        aria-label={`Di chuyển ${name}`}
        {...drag}
      >
        <HolderOutlined />
      </button>
      <button className="interface-field-title" onClick={select}>
        {title}
      </button>
      <Button
        size="small"
        type="text"
        disabled={first}
        aria-label={`Đưa ${name} lên`}
        icon={<ArrowUpOutlined />}
        onClick={() => move(-1)}
      />
      <Button
        size="small"
        type="text"
        disabled={last}
        aria-label={`Đưa ${name} xuống`}
        icon={<ArrowDownOutlined />}
        onClick={() => move(1)}
      />
      <Button
        size="small"
        type="text"
        aria-label={`Nhân bản ${name}`}
        icon={<CopyOutlined />}
        onClick={duplicate}
      />
      <Button
        size="small"
        type="text"
        danger
        aria-label={`Xóa ${name}`}
        icon={<DeleteOutlined />}
        onClick={remove}
      />
    </div>
  );
}
