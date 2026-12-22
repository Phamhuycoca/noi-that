import { Button, Empty, Progress, Tag } from "antd";

import { schema, find, stock, sum, total, today, type Row } from "../../model";
import { money, active, reminders } from "../../shared/report";
import {
  ShopOutlined,
  ToolOutlined,
  InboxOutlined,
  WalletOutlined,
} from "@ant-design/icons";
export function Overview({
  rows,
  go,
  can,
}: {
  rows: Row[];
  go: (k: string) => void;
  can: (k: string) => boolean;
}) {
  const orders = find(rows, "order").filter((r) => r.status !== "Đã hủy");
  const jobs = find(rows, "job").filter(active);
  const low = find(rows, "material").filter((r) => stock(rows, r.id) <= +r.min);
  const alerts = reminders(rows);
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today());
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 5 + i);
    return d.toISOString().slice(0, 7);
  });
  const points = months.map((m) =>
    sum(
      orders.filter((r) => r.date.startsWith(m)),
      total,
    ),
  );
  const cards = [
    {
      key: "order",
      title: "Đơn đang mở",
      value: orders.filter(active).length,
      icon: <ShopOutlined />,
    },
    {
      key: "job",
      title: "Lệnh đang mở",
      value: jobs.length,
      icon: <ToolOutlined />,
    },
    {
      key: "inventory",
      title: "Vật tư cần nhập",
      value: low.length,
      icon: <InboxOutlined />,
    },
    {
      key: "ledger",
      title: "Thu trừ chi",
      value: money(
        sum(find(rows, "income"), total) - sum(find(rows, "expense"), total),
      ),
      icon: <WalletOutlined />,
    },
  ];
  return (
    <>
      <div className="metrics">
        {cards
          .filter((c) => can(c.key))
          .map((c) => (
            <button key={c.key} onClick={() => go(c.key)}>
              {c.icon}
              {c.title}
              <strong>{c.value}</strong>
            </button>
          ))}
      </div>
      <div className="grid">
        {can("order") && (
          <section>
            <div className="row">
              <h3>Doanh số đơn hàng</h3>
              <Tag>6 tháng</Tag>
            </div>
            <strong>{money(points.reduce((a, b) => a + b, 0))}</strong>
            <div className="bars">
              {months.map((m, i) => (
                <div key={m} title={money(points[i])}>
                  <span
                    style={{
                      height:
                        Math.max(2, (points[i] * 90) / Math.max(1, ...points)) +
                        "%",
                    }}
                  />
                  {m.slice(5)}/{m.slice(2, 4)}
                </div>
              ))}
            </div>
          </section>
        )}
        <section>
          <div className="row">
            <h3>Lịch & cảnh báo</h3>
            <Tag color="orange">{alerts.length + low.length}</Tag>
          </div>
          {!alerts.length && !low.length && (
            <Empty description="Không có việc đến hạn trong 7 ngày" />
          )}
          <div className="scroll">
            {alerts.map((r) => (
              <button key={r.id} onClick={() => go(r.kind)}>
                {schema[r.kind].title} · {r.name}
                <Tag color={r.due < today() ? "red" : "gold"}>{r.due}</Tag>
              </button>
            ))}
            {low.map((r) => (
              <button key={r.id} onClick={() => go("inventory")}>
                {r.name}
                <Tag color="orange">
                  Còn {stock(rows, r.id)} {r.unit}
                </Tag>
              </button>
            ))}
          </div>
        </section>
        {can("job") && (
          <section>
            <div className="row">
              <h3>Tiến độ sản xuất</h3>
              <Button type="link" onClick={() => go("job")}>
                Tất cả →
              </Button>
            </div>
            {!jobs.length && <Empty description="Chưa có lệnh đang mở" />}
            {jobs.slice(0, 6).map((r) => (
              <div key={r.id}>
                {r.name} · {r.team}
                <Progress percent={+r.progress || 0} />
              </div>
            ))}
          </section>
        )}
        {can("order") && (
          <section>
            <div className="row">
              <h3>Đơn hàng gần đây</h3>
              <Button type="link" onClick={() => go("order")}>
                Tất cả →
              </Button>
            </div>
            {!orders.length && <Empty description="Chưa có đơn hàng" />}
            {orders.slice(0, 6).map((r) => (
              <div className="entry" key={r.id}>
                {r.name}
                <b>{money(total(r))}</b>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
