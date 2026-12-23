import { reserveActions } from "../features/inventory/reserve/actions";
import { countActions } from "../features/inventory/count/actions";
import { jobActions } from "../features/production/job/actions";
import { lazy, Suspense, useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { pathFor, screens } from "../router/paths";
import {
  Button,
  Input,
  Menu,
  Modal,
  Dropdown,
  Select,
  Tag,
  Empty,
  Popconfirm,
  message,
  Pagination,
} from "antd";
import {
  DashboardOutlined,
  TeamOutlined,
  ShopOutlined,
  ScissorOutlined,
  ToolOutlined,
  InboxOutlined,
  ShoppingCartOutlined,
  TruckOutlined,
  WalletOutlined,
  UserOutlined,
  SettingOutlined,
  PlusOutlined,
  MenuOutlined,
  SearchOutlined,
  BellOutlined,
  MoreOutlined,
  LogoutOutlined,
  PrinterOutlined,
  ExportOutlined,
} from "@ant-design/icons";
import {
  schema,
  today,
  labels,
  groups,
  roles,
  refs,
  find,
  total,
  type Row,
  type State,
} from "../model";
import { reports, money, report, reminders } from "../reports";
import { Editor, Detail } from "./Editor";
import { Overview } from "../features/overview";

import { LayoutCut } from "../features/engineering/layout/LayoutCut";
import { Timeline } from "./Timeline";
import { create } from "./create";
import { importCuts } from "../features/engineering/cut/importCuts";
const Planner = lazy(() => import("../features/engineering/planner"));
const InterfaceDesigner = lazy(() => import("../features/system/interface"));
const icons = [
  <TeamOutlined />,
  <ShopOutlined />,
  <ScissorOutlined />,
  <ToolOutlined />,
  <InboxOutlined />,
  <ShoppingCartOutlined />,
  <TruckOutlined />,
  <WalletOutlined />,
  <UserOutlined />,
  <SettingOutlined />,
];
const title = (key: string) =>
  (key === "interfaceDesigner" ? "Cấu hình giao diện" : undefined) ||
  schema[key]?.title ||
  reports[key]?.title ||
  "Tổng quan";
export function Admin({
  screen: key,
  collapsed,
  toggle,
  state,
  update,
  exit,
}: {
  screen: string;
  collapsed: boolean;
  toggle: (value: boolean) => void;
  state: State;
  update: (s: State) => void;
  exit: () => void;
}) {
  const { rows, role, user } = state;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = params.get("id");
  const detail = id
    ? rows.find((r) => r.kind === key && r.id === id)
    : undefined;
  const view = (row?: Row) =>
    navigate(pathFor(key, row?.id), { replace: !row });
  const [draft, edit] = useState<Row>();
  useEffect(() => {
    document.title = title(key) + " · Orbit";
  }, [key]);
  const [q, search] = useState(""),
    [status, filter] = useState(""),
    [page, paginate] = useState(1);
  const [from, start] = useState(""),
    [to, end] = useState("");
  const [busy, loading] = useState(false),
    [board, kanban] = useState(false);
  const [gantt, timeline] = useState(false);
  const [scan, code] = useState("");
  const [credentials, changePassword] = useState<{
    current: string;
    next: string;
  }>();
  const [msg, context] = message.useMessage();
  const s = schema[key];
  const screenGroup = screens.find((screen) => screen.key === key)?.group;
  const can = (k: string) =>
    roles[role].includes(schema[k]?.group ?? reports[k]?.group);
  const go = (k: string, id?: string) => {
    navigate(pathFor(k, id));
    if (window.innerWidth < 900) toggle(true);
  };
  const menu = [
    {
      key: "home",
      label: <Link to="/admin">Tổng quan</Link>,
      icon: <DashboardOutlined />,
    },
    ...groups.flatMap((g, i) =>
      roles[role].includes(i)
        ? [
            {
              key: "group" + i,
              label: g,
              icon: icons[i],
              children: screens
                .filter((screen) => screen.group === i)
                .map(({ key, path }) => ({
                  key,
                  label: <Link to={path}>{title(key)}</Link>,
                })),
            },
          ]
        : [],
    ),
  ];
  async function send(changes?: Row[]) {
    loading(true);
    try {
      const response = await fetch(changes ? "/api/save" : "/api/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes, version: state.version }),
      });
      if (response.status === 401) return exit();
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Không thể thực hiện thao tác");
      if (!changes) return exit();
      update(data);
      edit(undefined);
      paginate(1);
      msg.success("Đã lưu thay đổi");
    } catch (e) {
      msg.error(e instanceof Error ? e.message : "Không thể kết nối máy chủ");
    } finally {
      loading(false);
    }
  }
  const display = (r: Row, f: string) =>
    refs[f] ? rows.find((x) => x.id === r[f])?.name || r[f] : r[f];
  const matches = (r: Row) =>
    Object.values(r)
      .join(" ")
      .toLocaleLowerCase()
      .includes(q.trim().toLocaleLowerCase());
  const filtered = find(rows, key).filter(
    (r) =>
      (!status || status === r.status) &&
      (!from || r.date >= from) &&
      (!to || r.date <= to) &&
      (matches(r) ||
        s.fields.some((f) =>
          display(r, f)?.toLowerCase().includes(q.toLowerCase()),
        )),
  );
  const fields = s
    ? [
        "id",
        "name",
        ...s.fields
          .filter(
            (f) =>
              ![
                "name",
                "items",
                "link",
                "note",
                "password",
                "status",
                "amount",
              ].includes(f),
          )
          .slice(0, 4),
        ...(["items", "amount"].some((f) => s.fields.includes(f)) ||
        ["pay", "purchase", "piece"].includes(key)
          ? ["amount"]
          : []),
        ...(s.statuses.length ? ["status"] : []),
      ]
    : [];
  const data = report(key, rows, from, to).filter(matches);
  const columns = s ? fields : Object.keys(data[0] || {});
  const list: Row[] = s ? filtered : data;
  const writable = s && key !== "log";
  async function excel() {
    try {
      const { Workbook } = await import("exceljs");
      const book = new Workbook(),
        sheet = book.addWorksheet("Orbit");
      const cols = s
        ? ["id", ...s.fields.filter((f) => f !== "password"), "source"]
        : columns;
      sheet.addRow(cols.map((f) => labels[f] || f));
      for (const r of list) sheet.addRow(cols.map((f) => r[f] || ""));
      sheet.columns.forEach((c) => (c.width = 24));
      sheet.getRow(1).font = { bold: true };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
      a.download = key + ".xlsx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      msg.error("Không xuất được bảng tính");
    }
  }
  const actions = (r: Row) => (
    <div className="actions">
      <Button size="small" onClick={() => view(r)}>
        Xem
      </Button>
      {r.kind === "design" && r.filename?.toLowerCase().endsWith(".json") && (
        <Link to={pathFor("planner", r.id)}>Mở 2D/3D</Link>
      )}
      {writable && (
        <>
          <Button size="small" onClick={() => edit(r)}>
            Sửa
          </Button>
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                ...jobActions({ rows, r, edit, send, info: msg.info }),
                ...countActions({ rows, r, edit, send, info: msg.info }),
                ...reserveActions({ rows, r, edit, send, info: msg.info }),
                ...s.next.filter(can).map((k) => ({
                  key: k,
                  label: "Tạo " + title(k).toLowerCase(),
                  onClick: () => edit(create(k, r)),
                })),
                {
                  key: "copy",
                  label: "Sao chép",
                  onClick: () => edit(create(key, r)),
                },
                {
                  key: "remove",
                  danger: true,
                  label: "Xóa",
                  onClick: () =>
                    Modal.confirm({
                      title: "Xóa " + r.name + "?",
                      okText: "Xóa",
                      cancelText: "Hủy",
                      onOk: () => send([{ kind: key, id: r.id, remove: "1" }]),
                    }),
                },
              ],
            }}
          >
            <Button
              size="small"
              aria-label="Thao tác"
              icon={<MoreOutlined />}
            />
          </Dropdown>
        </>
      )}
    </div>
  );
  const dates = s?.fields.includes("date") || reports[key]?.dates;
  const alerts = reminders(rows);
  return (
    <div className={"workspace " + (collapsed ? "closed" : "")}>
      {context}
      {!collapsed && (
        <>
          <div className="shade" onClick={() => toggle(true)} />
          <nav>
            <div className="brand">
              <i />
              Orbit
            </div>
            <small>QUẢN LÝ XƯỞNG GỖ</small>
            <Menu
              theme="dark"
              mode="inline"
              selectedKeys={[key]}
              defaultOpenKeys={
                key === "home"
                  ? []
                  : ["group" + screenGroup]
              }
              items={menu}
              onClick={(e) => {
                if (window.innerWidth < 900) toggle(true);
                if (!(e.domEvent.target as HTMLElement).closest("a")) go(e.key);
              }}
            />
          </nav>
        </>
      )}
      <div className="content">
        <header>
          <Button
            type="text"
            aria-label="Menu"
            onClick={() => toggle(!collapsed)}
            icon={<MenuOutlined />}
          />
          <span>Orbit / {title(key)}</span>
          <Input
            className="scan"
            style={{ maxWidth: 200 }}
            value={scan}
            onChange={(e) => code(e.target.value)}
            onPressEnter={() => {
              const r = rows.find((x) => x.id === scan.trim().toUpperCase());
              if (!r) return msg.warning("Không tìm thấy mã");
              code("");
              go(r.kind, r.id);
            }}
            placeholder="Quét QR hoặc nhập mã ↵"
          />
          <div className="row">
            <Button
              type="text"
              icon={<BellOutlined />}
              onClick={() =>
                Modal.info({
                  title: "Lịch trong 7 ngày và quá hạn",
                  content: alerts.length
                    ? alerts.map((r) => (
                        <p key={r.id}>
                          {r.due} · {r.name}
                        </p>
                      ))
                    : "Không có lịch cần xử lý",
                })
              }
            >
              {alerts.length}
            </Button>
            <Button
              type="text"
              onClick={() =>
                user === "admin"
                  ? Modal.info({
                      title: "Tài khoản quản trị",
                      content:
                        "Đặt biến môi trường ADMIN_PASSWORD trước khi khởi động để đổi mật khẩu quản trị.",
                    })
                  : changePassword({ current: "", next: "" })
              }
            >
              {user} · {role}
            </Button>
            <Popconfirm title="Đăng xuất?" onConfirm={() => send()}>
              <Button aria-label="Đăng xuất" icon={<LogoutOutlined />} />
            </Popconfirm>
          </div>
        </header>
        <div className="body">
          <div className="row heading">
            <div>
              <small>
                {key === "home"
                  ? today()
                  : groups[screenGroup ?? 0]}
              </small>
              <h2>{title(key)}</h2>
            </div>
            <div className="row tools">
              {key === "log" && user === "admin" && (
                <Button
                  onClick={async () => {
                    try {
                      const res = await fetch("/api/backup", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: "{}",
                      });
                      if (!res.ok) throw Error();
                      Modal.success({
                        title: "Đã sao lưu trên máy chủ",
                        content: (await res.json()).file,
                      });
                    } catch {
                      msg.error("Sao lưu thất bại");
                    }
                  }}
                >
                  Sao lưu SQLite
                </Button>
              )}
              {key === "home"
                ? ["customer", "quote", "job", "in"]
                    .filter(can)
                    .slice(0, 2)
                    .map((k, i) => (
                      <Button
                        type={i ? "primary" : "default"}
                        key={k}
                        icon={<PlusOutlined />}
                        onClick={() => edit(create(k))}
                      >
                        {title(k)}
                      </Button>
                    ))
                : key !== "layout" &&
                  key !== "planner" &&
                  key !== "interfaceDesigner" && (
                    <>
                      <Button
                        icon={<PrinterOutlined />}
                        onClick={() => window.print()}
                      >
                        In / PDF
                      </Button>
                      <Button onClick={excel} icon={<ExportOutlined />}>
                        Excel
                      </Button>
                      {key === "cut" && (
                        <label className="upload">
                          Nhập Excel
                          <input
                            hidden
                            type="file"
                            accept=".xlsx"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void importCuts(file, send);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      )}
                      {key === "design" && (
                        <Link to={pathFor("planner")}>
                          Bố trí nội thất 2D/3D
                        </Link>
                      )}
                      {writable && (
                        <Button
                          type="primary"
                          icon={<PlusOutlined />}
                          onClick={() => edit(create(key))}
                        >
                          Thêm mới
                        </Button>
                      )}
                    </>
                  )}
            </div>
          </div>
          {key === "home" ? (
            <Overview rows={rows} go={go} can={can} />
          ) : key === "interfaceDesigner" ? (
            <Suspense fallback={<p>Đang tải trình cấu hình giao diện…</p>}>
              <InterfaceDesigner key={state.user} user={state.user} />
            </Suspense>
          ) : key === "planner" ? (
            <Suspense fallback={<p>Đang tải công cụ thiết kế…</p>}>
              <Planner
                key={state.user + ":" + (id || "draft")}
                id={id}
                state={state}
                edit={edit}
              />
            </Suspense>
          ) : key === "layout" ? (
            <LayoutCut rows={rows} />
          ) : (
            <>
              <section>
                <div className="row tools">
                  <Input
                    style={{ maxWidth: 300 }}
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder="Tìm theo mã, tên hoặc nội dung"
                    value={q}
                    onChange={(e) => {
                      search(e.target.value);
                      paginate(1);
                    }}
                  />
                  {s?.statuses.length > 0 && (
                    <Select
                      style={{ width: 180 }}
                      value={status}
                      options={["", ...s.statuses].map((value) => ({
                        value,
                        label: value || "Tất cả trạng thái",
                      }))}
                      onChange={(v) => {
                        filter(v);
                        paginate(1);
                      }}
                    />
                  )}
                  {dates && (
                    <div className="row">
                      <input
                        type="date"
                        aria-label="Từ ngày"
                        value={from}
                        onChange={(e) => {
                          start(e.target.value);
                          paginate(1);
                        }}
                      />
                      –
                      <input
                        type="date"
                        aria-label="Đến ngày"
                        value={to}
                        onChange={(e) => {
                          end(e.target.value);
                          paginate(1);
                        }}
                      />
                    </div>
                  )}
                  {["job", "task", "order"].includes(key) && (
                    <Button
                      onClick={() => {
                        timeline(false);
                        kanban(!board);
                      }}
                    >
                      {board ? "Danh sách" : "Kanban"}
                    </Button>
                  )}
                  {["project", "job", "task"].includes(key) && (
                    <Button
                      onClick={() => {
                        kanban(false);
                        timeline(!gantt);
                      }}
                    >
                      {gantt ? "Danh sách" : "Gantt"}
                    </Button>
                  )}
                  <Tag>{list.length} kết quả</Tag>
                </div>
                {gantt ? (
                  <Timeline rows={filtered} edit={edit} />
                ) : board ? (
                  <div className="board">
                    {s.statuses.map((t) => (
                      <div key={t}>
                        <h4>{t}</h4>
                        {filtered
                          .filter((r) => r.status === t)
                          .map((r) => (
                            <div key={r.id}>
                              <h4>{r.name}</h4>
                              <p>
                                {r.owner} · {r.due}
                              </p>
                              {actions(r)}
                            </div>
                          ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="tablebox">
                    <table>
                      <thead>
                        <tr>
                          {columns.map((f) => (
                            <th key={f}>{labels[f] || f}</th>
                          ))}
                          {s && <th className="tools">Thao tác</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((r, i) => (
                          <tr
                            className={
                              Math.floor(i / 15) === page - 1 ? "" : "printOnly"
                            }
                            key={r.id || i}
                          >
                            {columns.map((f) => (
                              <td key={f}>
                                {f === "status" ? (
                                  <Tag
                                    color={
                                      [
                                        "Hoàn tất",
                                        "Đã duyệt",
                                        "Đã giao",
                                      ].includes(r.status)
                                        ? "green"
                                        : "blue"
                                    }
                                  >
                                    {r.status}
                                  </Tag>
                                ) : f === "amount" ? (
                                  money(total(r))
                                ) : (
                                  display(r, f) || "—"
                                )}
                              </td>
                            ))}
                            {s && <td className="tools">{actions(r)}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {!list.length && (
                  <Empty
                    description={
                      writable
                        ? "Chưa có kết quả. Dùng Thêm mới để nhập dữ liệu."
                        : "Chưa có dữ liệu phù hợp"
                    }
                  />
                )}
                {!board && !gantt && (
                  <Pagination
                    className="tools"
                    current={page}
                    pageSize={15}
                    total={list.length}
                    onChange={paginate}
                    showSizeChanger={false}
                    hideOnSinglePage
                  />
                )}
              </section>
            </>
          )}
        </div>
      </div>
      {draft && (
        <Editor
          initial={draft}
          rows={
            state.projectOptions ? [...rows, ...state.projectOptions] : rows
          }
          close={() => edit(undefined)}
          submit={send}
          busy={busy}
        />
      )}
      <Modal
        open={!!detail}
        width={850}
        onCancel={() => view(undefined)}
        footer={
          <Button type="primary" onClick={() => window.print()}>
            In / Lưu PDF
          </Button>
        }
      >
        {detail && <Detail r={detail} rows={rows} />}
        {detail &&
          ["job", "task"].includes(detail.kind) &&
          ["Chờ xử lý", "Đang làm"].includes(detail.status) && (
            <Button
              type="primary"
              onClick={() => {
                const done = detail.status === "Đang làm";
                void send([
                  {
                    ...detail,
                    status: done ? "Hoàn tất" : "Đang làm",
                    start: detail.start || today(),
                    progress: done ? "100" : detail.progress,
                  },
                ]);
                view(undefined);
              }}
            >
              {detail.status === "Đang làm" ? "Hoàn tất" : "Bắt đầu"}
            </Button>
          )}
      </Modal>
      <Modal
        open={!!credentials}
        title="Đổi mật khẩu"
        okText="Đổi và đăng xuất"
        cancelText="Hủy"
        onCancel={() => changePassword(undefined)}
        onOk={async () => {
          try {
            const res = await fetch("/api/password", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(credentials),
            });
            if (!res.ok) throw Error();
            exit();
          } catch {
            msg.error(
              "Kiểm tra mật khẩu hiện tại và mật khẩu mới (10–256 ký tự).",
            );
          }
        }}
      >
        {credentials && (
          <div className="fields">
            <Input.Password
              placeholder="Mật khẩu hiện tại"
              value={credentials.current}
              onChange={(e) =>
                changePassword({ ...credentials, current: e.target.value })
              }
            />
            <Input.Password
              placeholder="Mật khẩu mới"
              value={credentials.next}
              onChange={(e) =>
                changePassword({ ...credentials, next: e.target.value })
              }
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
