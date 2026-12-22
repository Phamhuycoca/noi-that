import { type Row, roles, groups } from "../../../model";
function build(): Row[] {
  return Object.entries(roles).map(([role, list]) => ({
    "Vai trò": role,
    "Phân hệ được xem và chỉnh sửa": list.map((i) => groups[i]).join(", "),
  }));
}
export default { title: "Vai trò & phân quyền", group: 9, dates: false, build };
