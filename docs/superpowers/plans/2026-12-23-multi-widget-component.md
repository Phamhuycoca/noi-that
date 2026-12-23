# Component nhiều widget Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tạo component từ nhiều widget Ant Design, kéo đổi rộng/cao từng widget, và thêm component vào giao diện như một khối.

**Architecture:** Mở rộng `DesignerConfig` bằng chiều cao, lưới 12 cột và kiểu khối (`DesignerBlock`) chứa các field. Component luôn dùng lưới 12 cột; giao diện giữ 1–3 cột và có thể chứa khối. Trình thiết kế, bản xem trước và schema cùng đọc một nguồn kích thước.

**Tech Stack:** React 19, Ant Design 6, dnd-kit, Formily, Vitest, Playwright. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-23-multi-widget-component-design.md`

## Global Constraints

- Mọi đường dẫn tệp ngắn bên dưới nằm trong `src/features/system/interface/`.
- Khóa lưu trữ giữ nguyên `orbit:interfaces:v2:<user>`; trường dữ liệu mới là tùy chọn.
- Tối đa 100 widget mỗi cấu hình, tính cả widget trong khối; tên trường duy nhất trong toàn cấu hình.
- Chiều cao 32–800 px, số nguyên; bỏ trống là tự động. Chiều rộng trong component: 2–12 trên giao diện chỉnh sửa, dữ liệu chấp nhận 1–12.
- Không có khối lồng khối. Chỉ 13 widget hiện có.
- Màn hình ≤700px xếp một cột và ẩn tay kéo.
- Chuỗi giao diện bằng tiếng Việt. Chạy test từ `C:\noi-that` (chữ C hoa), nếu không Vitest báo lỗi `reading 'config'`.
- Mỗi commit kết thúc bằng `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. Thêm cùng một component hai lần: tên trường không trùng, lưu được (Task 2).
2. Component/giao diện lưu trước thay đổi này: mở được, không mất widget (Task 2).
3. Chỉ kéo chiều rộng: chiều cao vẫn tự động, không bị đóng băng (Task 3).
4. Trường bắt buộc nằm trong khối: xem trước vẫn báo lỗi khi để trống (Task 1).
5. Thêm khối làm vượt 100 widget: bị từ chối kèm thông báo, giao diện không đổi (Task 4).

---

### Task 1: Mô hình dữ liệu, schema và bản xem trước

**Files:**
- Modify: `model.ts`, `Renderer.tsx`, `ControlPreview.tsx`
- Test: `model.test.ts`, `interface.test.tsx`

**Interfaces (Produces):**
```ts
type DesignerField = { /* như cũ */ height?: number };
type DesignerBlock = { id: string; kind: "Block"; title: string; fullWidth: boolean; columnSpan?: number; fields: DesignerField[] };
type DesignerItem = DesignerField | DesignerBlock;
type DesignerConfig = { /* như cũ */ columns: 1 | 2 | 3 | 12; fields: DesignerItem[] };
isBlock(item: DesignerItem): item is DesignerBlock
allFields(config: DesignerConfig): DesignerField[]   // trải phẳng cả khối
fieldSpan(item: Pick<DesignerItem, "fullWidth" | "columnSpan">, columns: number): number
controlStyle(field: DesignerField): { width?: string; height?: number }
frameHeight(field: DesignerField): number | undefined
```
`controlStyle` bỏ width và height với `Switch`, `Checkbox`, `Rate`; `frameHeight` chỉ trả `height` cho ba loại này.

- [ ] **Step 1: Viết test lỗi** trong `model.test.ts`, với `block = { id: "b1", kind: "Block", title: "Khách", fullWidth: true, fields: [{ ...makeField("Input"), name: "customer", columnSpan: 6, height: 48 }] }`:
```ts
expect(parseConfig(JSON.parse(JSON.stringify({ ...emptyConfig, fields: [block] })))).toEqual({ ...emptyConfig, fields: [block] });
// từng trường hợp sau phải toThrow():
//   height 31, 801, 40.5; columnSpan 13; columns 4
//   khối chứa khối; khối rỗng; tên hoặc id trùng giữa trong và ngoài khối
//   khối có 100 field + 1 field ngoài
const cell = toSchema({ ...emptyConfig, fields: [block] }).properties.layout.properties.b1;
expect(cell.properties.grid["x-component-props"].columns).toBe(12);
const inner = cell.properties.grid.properties[block.fields[0].id];
expect(inner["x-component-props"].span).toBe(6);
expect(inner.properties.customer["x-component-props"].style.height).toBe(48);
expect(controlStyle({ ...makeField("Switch"), height: 80 })).toEqual({});
expect(frameHeight({ ...makeField("Switch"), height: 80 })).toBe(80);
```
Trong `interface.test.tsx`: `Renderer` với khối có Input `required` → bấm "Kiểm tra biểu mẫu" thấy "Vui lòng kiểm tra các trường bắt buộc."; điền giá trị rồi bấm lại thấy thông báo hợp lệ.
- [ ] **Step 2:** Chạy `npx vitest run src/features/system/interface/model.test.ts` → FAIL.
- [ ] **Step 3:** Cài đặt trong `model.ts`. Tách hàm kiểm tra field và hàm dựng schema cho một field để dùng chung cho trong và ngoài khối. Khối trong schema: `Cell` → void `grid` (`x-component: "Grid"`, `columns: 12`) → các `Cell`.
- [ ] **Step 4:** `Cell` nhận `minHeight?: number` từ `frameHeight`. `ControlPreview` dùng `controlStyle(field)`; bỏ `rows={3}` của TextArea khi có `height`.
- [ ] **Step 5:** Chạy lại hai tệp test → PASS. Lỗi kiểu ở `Editor.tsx`/`index.tsx` do `DesignerItem` được sửa tối thiểu bằng `isBlock`; `npx tsc -b` → không lỗi.
- [ ] **Step 6:** Commit `feat: model widget height and component blocks`.

### Task 2: Thư viện component

**Files:** Modify `library.ts`, `index.tsx`; Test `library.test.ts`, `interface.test.tsx`

**Interfaces (Produces):**
```ts
toComponentConfig(config: DesignerConfig): DesignerConfig  // columns 12, trải phẳng khối
toBlock(config: DesignerConfig): DesignerBlock             // id/name mới
instantiate(config: DesignerConfig): DesignerItem[]        // 1 widget → field rời; nhiều widget → [toBlock]
copyFields(config: DesignerConfig): DesignerItem[]         // sao chép sâu cả khối, id/name mới
```

- [ ] **Step 1: Viết test lỗi:**
```ts
// toComponentConfig: đúng 1 field, columns 1 → columns 12, fullWidth true
// 2 field, columns 2, span 1 → mỗi field columnSpan 6; fullWidth giữ nguyên
// columns đã là 12 → giữ nguyên span và height
// instantiate(2 field) hai lần → 2 khối, 4 tên field khác nhau, giữ columnSpan/height
// instantiate(1 field) → 1 field không phải khối, fullWidth false, columnSpan undefined, giữ height
// copyFields với khối → id khối, id và name field đều mới; sửa options bản sao không đổi bản gốc
```
Thay test "configures one Ant Design control per preset…": bản lưu cũ có component 2 field vẫn hiện là `Component Mẫu cũ`, 2 trường; lưu component 2 widget thành công với `fields` dài 2 và `columns` 12.
- [ ] **Step 2:** Chạy hai tệp test → FAIL.
- [ ] **Step 3:** Cài đặt. `loadLibrary` bỏ bước đổi component nhiều field thành interface. `save` trong `index.tsx`: component rỗng bị chặn với "Component cần ít nhất một widget."; bỏ giới hạn đúng một widget.
- [ ] **Step 4:** Thẻ danh sách: component hiện tag "Component"; số trường và nhãn lấy từ `allFields`; bỏ "· N cột" với component. Sửa câu mô tả rỗng và phần giới thiệu cho khớp.
- [ ] **Step 5:** Phần test lưu 2 widget cần Task 3; đánh dấu `it.todo` ở đây và hoàn tất ở Task 3. Các test còn lại PASS. Commit `feat: support multi-widget components in the library`.

### Task 3: Thiết kế component nhiều widget và kéo kích thước

**Files:** Create `FieldCard.tsx` (chuyển `FieldCard` từ `Editor.tsx`); Modify `ResizeHandle.tsx`, `Editor.tsx`, `styles.css`; Test `interface.test.tsx`

**Interfaces (Produces):**
- `ResizeHandle`: `pixelsPerUnit` chỉ chia chiều rộng; prop mới `keyStep?: Size` (mặc định 20×20, Shift 100); `commit(size: Size, start: Size)`.
- `FieldCard` prop `resize(change: { columnSpan?: number; height?: number }): void`, chỉ gồm chiều đã đổi.

- [ ] **Step 1: Viết test lỗi** (qua `InterfaceDesigner`, màn hình Tạo component):
```ts
// thêm "Ô nhập văn bản" rồi "Danh sách lựa chọn" → 2 nút "Cấu hình …"; lưu → fields dài 2, columns 12
// nhân bản một widget → 3 widget
// const handle = getByRole("button", { name: "Đổi kích thước Ô nhập văn bản" })
// ArrowRight → columnSpan 7, height undefined
// ArrowDown  → height là số ≥ 32, columnSpan không đổi
// "Hoàn tác" → trở về giá trị trước
// ô "Chiều cao widget (px)" nhập 120 → height 120; bấm "Chiều cao tự động" → undefined
```
- [ ] **Step 2:** Chạy `interface.test.tsx` → FAIL.
- [ ] **Step 3:** `Editor.tsx`: mở component qua `toComponentConfig(item.config)`; bỏ nhánh thay thế trong `add`, `addTemplate`, `duplicate`. Widget mới trong component có `columnSpan: 6` (TextArea vẫn `fullWidth`). `addTemplate` trong component chèn các field phẳng.
- [ ] **Step 4:** `FieldCard`: một tay kéo góc, nhãn `Đổi kích thước ${title}`, dùng cho cả component và field rời trong giao diện. Rộng theo cột (min 2 khi lưới 12, còn lại min 1), cao 32–800, `keyStep` 1×8. `read()` trả `Math.max(32, field.height ?? chiều cao đo được của widget)`. Khung mẫu áp dụng kích thước nháp khi đang kéo.
- [ ] **Step 5:** Bảng bên phải: ẩn "Số cột" với component; chọn chiều rộng 2–12 với lưới 12; thêm ô chiều cao và nút "Chiều cao tự động". Cập nhật các câu hướng dẫn "chọn control khác sẽ thay thế".
- [ ] **Step 6:** CSS: ẩn tay kéo widget ở ≤700px; thanh nút của thẻ hẹp xuống dòng, không tràn.
- [ ] **Step 7:** Hoàn tất `it.todo` của Task 2. Test và `npx tsc -b` → PASS. Commit `feat: design components from several resizable widgets`.

### Task 4: Khối trong giao diện

**Files:** Create `BlockCard.tsx`; Modify `Editor.tsx`, `styles.css`; Test `interface.test.tsx`

**Interfaces (Consumes):** `instantiate`, `toComponentConfig`, `copyFields`, `isBlock`, `allFields`.

- [ ] **Step 1: Viết test lỗi:**
```ts
// component 2 widget, thêm 2 lần vào giao diện → 2 nút "Cấu hình khối <tên>", lưu được, 4 tên field khác nhau
// "Xóa khối <tên>" xóa cả khối; Hoàn tác khôi phục; "Nhân bản khối <tên>" tạo tên field mới
// giao diện đã có 99 widget + khối 2 widget → hiện "Mỗi giao diện tối đa 100 trường.", số mục không đổi
// nhập JSON component (columns 12) vào giao diện → 1 khối, columns 2
// nhập JSON giao diện có khối vào component → trải phẳng, columns 12
```
- [ ] **Step 2:** Chạy `interface.test.tsx` → FAIL.
- [ ] **Step 3:** `BlockCard`: sortable như `FieldCard`, tiêu đề khối, nút lên/xuống/nhân bản/xóa, lưới 12 cột bên trong hiển thị nhãn và `ControlPreview` ở chế độ `inert`; `ResizeHandle` ngang theo cột của giao diện.
- [ ] **Step 4:** `Editor.tsx`: `addTemplate` dùng `instantiate`; mọi giới hạn 100 dùng `allFields(config).length`; kiểm tra trùng tên trường dùng `allFields`. Khi chọn khối, bảng bên phải hiện tên khối, "Chiếm toàn bộ hàng", chiều rộng theo cột và ghi chú "Sửa widget trong màn hình component rồi thêm lại khối."
- [ ] **Step 5:** Test và `npx tsc -b` → PASS. Commit `feat: insert components as blocks in interfaces`.

### Task 5: Kiểm thử trình duyệt và tài liệu

**Files:** Modify `workshop.test.mjs`, `README.md`

- [ ] **Step 1:** Thêm vào kịch bản trình duyệt, sau phần thiết kế giao diện hiện có: tạo component, kéo 2 widget từ bảng trái bằng chuột, kéo góc widget đầu sang phải và xuống 60px, lưu, tải lại; so `boundingBox` của widget trong thiết kế và xem trước: cao lệch ≤2px. Thêm component vào giao diện, kiểm tra một khối; ở 390×844 `document.body.scrollWidth <= innerWidth`.
- [ ] **Step 2:** Cập nhật mục "Cấu hình giao diện kéo thả" trong README: component nhiều widget, kích thước, khối; bỏ câu nói control mới thay control cũ và câu về mẫu nhiều trường được chuyển thành giao diện.
- [ ] **Step 3:** Chạy `npm test`, `npm run test:planner`, `npm run lint` → không lỗi mới so với trước thay đổi.
- [ ] **Step 4:** Commit `test: cover resizable multi-widget components in the browser`.
