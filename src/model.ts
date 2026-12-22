import featureCustomer from "./features/sales/customer/index.ts";
import featureSurvey from "./features/sales/survey/index.ts";
import featureProject from "./features/sales/project/index.ts";
import featureQuote from "./features/sales/quote/index.ts";
import featureContract from "./features/sales/contract/index.ts";
import featureOrder from "./features/sales/order/index.ts";
import featureDiary from "./features/sales/diary/index.ts";
import featureCategory from "./features/products/category/index.ts";
import featureProduct from "./features/products/product/index.ts";
import featureFinish from "./features/products/finish/index.ts";
import featureBom from "./features/engineering/bom/index.ts";
import featureDesign from "./features/engineering/design/index.ts";
import featureCut from "./features/engineering/cut/index.ts";
import featureJob from "./features/production/job/index.ts";
import featureStage from "./features/production/stage/index.ts";
import featureTask from "./features/production/task/index.ts";
import featureQc from "./features/production/qc/index.ts";
import featureMachine from "./features/production/machine/index.ts";
import featureRepair from "./features/production/repair/index.ts";
import featureWarehouse from "./features/inventory/warehouse/index.ts";
import featureMaterial from "./features/inventory/material/index.ts";
import featureIn from "./features/inventory/in/index.ts";
import featureOut from "./features/inventory/out/index.ts";
import featureTransfer from "./features/inventory/transfer/index.ts";
import featureReserve from "./features/inventory/reserve/index.ts";
import featureCount from "./features/inventory/count/index.ts";
import featureScrap from "./features/inventory/scrap/index.ts";
import featureSupplier from "./features/purchasing/supplier/index.ts";
import featureRequest from "./features/purchasing/request/index.ts";
import featurePurchase from "./features/purchasing/purchase/index.ts";
import featureReturn from "./features/purchasing/return/index.ts";
import featureDelivery from "./features/delivery/shipment/index.ts";
import featureInstall from "./features/delivery/install/index.ts";
import featureAccept from "./features/delivery/accept/index.ts";
import featureWarranty from "./features/delivery/warranty/index.ts";
import featureIncome from "./features/finance/income/index.ts";
import featureExpense from "./features/finance/expense/index.ts";
import featureTeam from "./features/hr/team/index.ts";
import featureStaff from "./features/hr/staff/index.ts";
import featureTime from "./features/hr/time/index.ts";
import featureAdvance from "./features/hr/advance/index.ts";
import featurePiece from "./features/hr/piece/index.ts";
import featurePay from "./features/hr/pay/index.ts";
import featureBranch from "./features/system/branch/index.ts";
import featureAccount from "./features/system/account/index.ts";
import featureLog from "./features/system/log/index.ts";
import type { Schema } from "./shared/feature.ts";
export type Row = Record<string, string>;
export type State = {
  projectOptions?: Row[];
  rows: Row[];
  version: number;
  user: string;
  role: string;
};
export const groups = [
  "Kinh doanh",
  "Sản phẩm",
  "Kỹ thuật",
  "Sản xuất",
  "Kho hàng",
  "Mua hàng",
  "Giao hàng & bảo hành",
  "Tài chính",
  "Nhân sự",
  "Hệ thống",
];
export const roles: Record<string, number[]> = {
  "Quản trị": groups.map((_, i) => i),
  "Kinh doanh": [0, 1, 6],
  "Kỹ thuật": [1, 2, 3, 4],
  "Thủ kho": [4, 5],
  "Kế toán": [0, 1, 4, 5, 7, 8],
  "Quản đốc": [0, 1, 2, 3, 4, 5, 6, 8],
};
export const labels: Row = {
  id: "Mã",
  name: "Tên / nội dung",
  phone: "Điện thoại",
  address: "Địa chỉ",
  email: "Email",
  category: "Phân loại",
  customer: "Khách hàng",
  project: "Công trình",
  room: "Khu vực",
  date: "Ngày",
  due: "Hạn / lịch hẹn",
  owner: "Phụ trách",
  status: "Trạng thái",
  note: "Ghi chú",
  link: "Liên kết tài liệu / ảnh",
  product: "Sản phẩm",
  material: "Vật tư",
  length: "Dài (mm)",
  width: "Rộng (mm)",
  height: "Cao (mm)",
  thick: "Dày (mm)",
  unit: "Đơn vị",
  price: "Đơn giá",
  qty: "Số lượng",
  min: "Tồn tối thiểu",
  color: "Màu / mã màu",
  edge: "Dán cạnh (mm/chi tiết)",
  grain: "Hướng vân",
  loss: "Hao hụt (%)",
  order: "Đơn hàng",
  job: "Lệnh sản xuất",
  progress: "Tiến độ (%)",
  supplier: "Nhà cung cấp",
  warehouse: "Kho",
  target: "Kho nhận",
  staff: "Nhân viên",
  team: "Tổ đội",
  rate: "Lương / công",
  days: "Số công",
  hours: "Giờ tăng ca",
  overtime: "Đơn giá tăng ca",
  bonus: "Thưởng / phụ cấp",
  deduct: "Khấu trừ",
  advance: "Tạm ứng",
  amount: "Số tiền",
  account: "Quỹ / tài khoản",
  discount: "Giảm (%)",
  vat: "VAT (%)",
  extra: "Vận chuyển / lắp đặt",
  items: "Hạng mục",
  version: "Phiên bản",
  role: "Vai trò",
  password: "Mật khẩu mới",
  source: "Chứng từ gốc",
  machine: "Thiết bị",
  defects: "Số lỗi",
  driver: "Tài xế / xe",
  tax: "Mã số thuế",
  purchase: "Đơn mua",
  position: "Vị trí",
  branch: "Chi nhánh",
  start: "Bắt đầu",
  end: "Kết thúc",
  contract: "Hợp đồng",
};
export const numbers =
  "length width height thick price qty min edge loss progress rate days hours overtime bonus deduct advance amount discount vat extra defects".split(
    " ",
  );
export const dates = ["date", "due", "start", "end"];
export const today = () =>
  new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
export const choices: Record<string, string[]> = {
  grain: ["Theo chiều dài", "Cho phép xoay"],
  role: Object.keys(roles).slice(1),
  unit: [
    "Cái",
    "Bộ",
    "m²",
    "Mét dài",
    "m³",
    "Tấm",
    "Mét",
    "Kg",
    "Lít",
    "Hộp",
    "Cuộn",
    "Công",
  ],
};
export const schema: Record<string, Schema> = Object.fromEntries(
  [
    featureCustomer,
    featureSurvey,
    featureProject,
    featureQuote,
    featureContract,
    featureOrder,
    featureDiary,
    featureCategory,
    featureProduct,
    featureFinish,
    featureBom,
    featureDesign,
    featureCut,
    featureJob,
    featureStage,
    featureTask,
    featureQc,
    featureMachine,
    featureRepair,
    featureWarehouse,
    featureMaterial,
    featureIn,
    featureOut,
    featureTransfer,
    featureReserve,
    featureCount,
    featureScrap,
    featureSupplier,
    featureRequest,
    featurePurchase,
    featureReturn,
    featureDelivery,
    featureInstall,
    featureAccept,
    featureWarranty,
    featureIncome,
    featureExpense,
    featureTeam,
    featureStaff,
    featureTime,
    featureAdvance,
    featurePiece,
    featurePay,
    featureBranch,
    featureAccount,
    featureLog,
  ].map((f) => [f.key, f]),
);
export const refs: Row = {
  customer: "customer",
  project: "project",
  order: "order",
  job: "job",
  product: "product",
  material: "material",
  supplier: "supplier",
  warehouse: "warehouse",
  target: "warehouse",
  staff: "staff",
  machine: "machine",
  contract: "contract",
  purchase: "purchase",
};
export const find = (rows: Row[], kind: string) =>
  rows.filter((r) => r.kind === kind);
export const sum = (rows: Row[], fn: (r: Row) => number) =>
  rows.reduce((s, r) => s + fn(r), 0);
export const lines = (r: Row): Row[] => JSON.parse(r.items || "[]");
export function lineTotal(r: Row) {
  const factor =
    (
      {
        "m²": (+r.length * +r.width) / 1e6,
        "Mét dài": +r.length / 1000,
        "m³": (+r.length * +r.width * +r.height) / 1e9,
      } as Record<string, number>
    )[r.unit] ?? 1;
  return Math.round(factor * +r.qty * +r.price);
}
export function total(r: Row) {
  if (r.items)
    return Math.round(
      (sum(lines(r), lineTotal) * (1 - Number(r.discount || 0) / 100) +
        Number(r.extra || 0)) *
        (1 + Number(r.vat || 0) / 100),
    );
  if (r.kind === "pay")
    return (
      +r.days * +r.rate +
      +r.hours * +r.overtime +
      +r.qty * +r.price +
      +r.bonus -
      +r.advance -
      +r.deduct
    );
  return Number(r.amount || 0) || Number(r.qty || 0) * Number(r.price || 0);
}
export function stock(rows: Row[], material: string, warehouse?: string) {
  return +sum(
    rows.filter((r) => r.material === material),
    (r) => {
      const q = +r.qty;
      if (r.kind === "transfer")
        return (
          q *
          (Number(r.target === warehouse) - Number(r.warehouse === warehouse))
        );
      if (warehouse && warehouse !== r.warehouse) return 0;
      if (r.kind === "in") return q;
      if (
        ["out", "return"].includes(r.kind) ||
        (r.kind === "reserve" && r.status === "Đã giữ")
      )
        return -q;
      return 0;
    },
  ).toFixed(6);
}
export function validate(rows: Row[]) {
  const ids = new Map(rows.map((r) => [r.id, r.kind]));
  for (const r of rows) {
    const s = schema[r.kind];
    if (!s || s.required.some((f) => !r[f]?.trim()))
      throw Error("Thiếu trường bắt buộc ở " + r.id);
    if (r.start && r.due && r.start > r.due)
      throw Error("Ngày bắt đầu sau hạn hoàn thành");
    for (const [key, fields] of Object.entries({
      project: ["customer"],
      order: ["project", "customer"],
      purchase: ["supplier", "material"],
      contract: ["project", "customer"],
    })) {
      if (!r[key]) continue;
      const parent = rows.find((x) => x.id === r[key]);
      if (fields.some((f) => r[f] && parent?.[f] && r[f] !== parent[f]))
        throw Error("Chứng từ không khớp " + labels[key] + " ở " + r.id);
    }
    if (r.kind === "purchase") {
      const related = rows.filter((x) => x.purchase === r.id);
      const received = sum(find(related, "in"), (x) => +x.qty);
      if (
        received > +r.qty ||
        sum(find(related, "return"), (x) => +x.qty) > received
      )
        throw Error("Kiểm tra số lượng đặt, đã nhập và đã trả");
    }
    for (const f of s.fields) {
      const v = r[f];
      if (!v) continue;
      if (refs[f] && ids.get(v) !== refs[f])
        throw Error("Liên kết không hợp lệ hoặc đang được dùng ở " + r.id);
      if (
        numbers.includes(f) &&
        (!Number.isFinite(+v) ||
          +v < 0 ||
          +v > 1e15 ||
          (["progress", "discount", "vat"].includes(f) && +v > 100))
      )
        throw Error("Kiểm tra " + labels[f]);
      if (choices[f] && !choices[f].includes(v))
        throw Error("Kiểm tra " + labels[f]);
    }
    if (s.statuses.length && !s.statuses.includes(r.status))
      throw Error("Trạng thái không hợp lệ");
    if (
      r.kind === "account" &&
      (!/^[a-z0-9._-]{3,40}$/i.test(r.name) ||
        r.name === "admin" ||
        rows.some(
          (x) => x.kind === "account" && x.id !== r.id && x.name === r.name,
        ))
    )
      throw Error("Tên tài khoản không hợp lệ hoặc đã dùng");
    if (r.kind === "transfer" && r.target === r.warehouse)
      throw Error("Hai kho phải khác nhau");
    if (s.required.includes("qty") && r.kind !== "count" && !(+r.qty > 0))
      throw Error("Số lượng phải dương");
    if (
      r.kind === "cut" &&
      (!Number.isInteger(+r.qty) ||
        +r.qty > 2000 ||
        !+r.length ||
        !+r.width ||
        !+r.thick)
    )
      throw Error("Kiểm tra kích thước và số lượng cắt (1–2000)");
    if (r.warehouse && stock(rows, r.material, r.warehouse) < 0)
      throw Error("Kho không đủ vật tư khả dụng");
    if (
      r.items &&
      (!lines(r).length ||
        lines(r).some(
          (l) =>
            !l.name?.trim() ||
            !(+l.qty > 0) ||
            !(+l.price >= 0) ||
            !(lineTotal(l) >= 0) ||
            !Number.isFinite(lineTotal(l)) ||
            (+l.price > 0 && !lineTotal(l)),
        ))
    )
      throw Error("Kiểm tra hạng mục, số lượng, kích thước và đơn giá");
  }
}
