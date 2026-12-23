# Trang cho khách xem Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng trang giới thiệu từ component và widget nội dung, xuất bản thành link khách xem không cần đăng nhập.

**Architecture:** Widget nội dung là một nhánh kiểu riêng (`ContentField`) cạnh widget nhập liệu, dùng chung lưới, kéo thả và kích thước. Máy chủ lưu bản đăng và ảnh trong hai bảng SQLite riêng, tách khỏi dữ liệu nghiệp vụ. Trang `/p/<mã>` nằm ngoài luồng đăng nhập và dựng bằng cùng `Renderer`.

**Tech Stack:** React 19, Ant Design 6, dnd-kit, Formily, node:sqlite, Vitest, Playwright. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-23-customer-pages-design.md`

## Global Constraints

- Tệp ngắn bên dưới nằm trong `src/features/system/interface/`. Chạy lệnh từ `C:/noi-that` (chữ C hoa).
- 100 widget mỗi cấu hình; chiều cao 32–800 px; cấu hình ≤200 KB; chữ ngắn ≤200, chữ dài ≤5.000 ký tự.
- Link chỉ `http:`, `https:`, `tel:`, `mailto:`. Mọi nội dung là chữ thuần.
- Ảnh JPEG/PNG/WebP ≤5 MB, kiểm tra byte đầu; tối đa 500 ảnh, 100 trang. Mã công khai ≥128 bit ngẫu nhiên.
- Chỉ quyền nhóm Hệ thống (9) được tải ảnh, xuất bản, ngừng đăng.
- API công khai chỉ trả `title`, `config` và byte ảnh.
- Không dùng API antd deprecated. Chữ tiếng Việt.

## Review Focus

1. Bản lưu cũ và tệp JSON cũ không có widget nội dung: mở, lưu, xuất như trước (Task 1).
2. Sửa nháp sau khi đăng: trang khách giữ nguyên tới khi bấm cập nhật (Task 5).
3. Hai người đang nhập liệu nghiệp vụ khi có người xuất bản: không bị báo xung đột 409 (Task 3).
4. Nháp chỉ còn ở máy khác hoặc đã bị xóa: vẫn ngừng đăng được từ tab Trang đã đăng (Task 4).
5. Ảnh đã mất trên máy chủ: trang vẫn hiện, chỗ ảnh là khung xám có mô tả (Task 2).

---

### Task 1: Kiểu dữ liệu và kiểm tra widget nội dung

**Files:** Create `content.ts`, `content.test.ts`; Modify `model.ts`, `library.ts`

**Interfaces (Produces):**
```ts
// content.ts
contentKinds: Record<ContentKind, string>           // 14 loại, tên tiếng Việt
type Align = "left" | "center" | "right"
type ContentMap = {
  Heading: { text; level: 1|2|3; align }            Paragraph: { text; align }
  Notice: { title; text; tone: "info"|"success"|"warning"|"error" }
  Tags: { items: string[]; color: string }           Picture: { image; alt; fit: "cover"|"contain" }
  Gallery: { images: { image; alt }[]; autoplay: boolean }
  Product: { image; alt; name; price; text; link }   DataTable: { columns: string[]; rows: string[][] }
  Specs: { items: { label; value }[] }               Metric: { label; value; unit }
  Process: { steps: { title; text }[]; current: number | null }
  Faq: { items: { question; answer }[] }             LinkButton: { text; link; primary: boolean; align }
  Line: { text }
}
defaultContent(kind), parseContent(kind, value)      // ném lỗi khi sai
safeLink(link: string): boolean                      // rỗng là hợp lệ
contentLabel(kind, content): string
imageIds(config: DesignerConfig): string[]           // đặt ở model.ts
// model.ts
type ContentField = { id; kind; fullWidth; columnSpan?; height?; content }
type InputField = /* DesignerField cũ */;  type DesignerField = InputField | ContentField
isContent(field): field is ContentField;  fieldLabel(field): string
```
- [ ] Test: mỗi loại đi trọn vòng `parseConfig(JSON)`; chữ quá dài, link `javascript:`/`//x`/`data:`, ảnh có mã sai, 11 ảnh, 9 cột, 51 hàng, hàng lệch số cột bị từ chối; 101 widget nội dung bị từ chối; sao chép sâu nội dung; cấu hình cũ giữ nguyên.
- [ ] Cài đặt; giới hạn 100 đếm theo widget thay vì theo tên trường. Commit `feat: model content widgets`.

### Task 2: Hiển thị và chỉnh sửa widget nội dung

**Files:** Create `ContentView.tsx`, `ContentSettings.tsx`, `content.test.tsx`; Modify `Renderer.tsx`, `ControlPreview.tsx`, `FieldCard.tsx`, `BlockCard.tsx`, `Editor.tsx`, `index.tsx`, `styles.css`

**Interfaces:** `ContentView({ field })`; `ContentSettings({ field, change })` với `change(content)`; `Renderer({ config, readOnly?: boolean })`; `uploadImage(file: File): Promise<string>` trong `api.ts`; ảnh lấy từ `/api/public/image/<mã>`.
- [ ] Test: mỗi loại hiện nội dung; `{{1+1}}` và `<b>` là chữ thuần; ảnh lỗi hiện khung có mô tả; chỉnh nội dung rồi lưu; link sai báo ngay và không ghi vào cấu hình; `readOnly` không có nút "Kiểm tra biểu mẫu"; bảng trái có hai nhóm Nội dung và Nhập liệu.
- [ ] Test: chọn khối trong giao diện, sửa nội dung một widget bên trong; khối còn lại từ cùng component không đổi; Hoàn tác khôi phục.
- [ ] Cài đặt. Commit `feat: design and show content widgets`.

### Task 3: API trang và ảnh

**Files:** Create `server/pages.ts`, `server/pages.test.ts`; Modify `vite.config.ts`, `vitest.config.ts`, `tsconfig.node.json`, `restore.mjs`

**Interfaces (Produces):**
```ts
createPages(db: DatabaseSync): {
  publish(owner, itemId, config)   // owner: mã tài khoản hoặc "admin": PublishedPage   unpublish(user, id): boolean
  list(user): PublishedPage[]                    publicPage(id): { title; config } | undefined
  addImage(user, bytes: Buffer): string          image(id): { type; content } | undefined
}
type PublishedPage = { id; itemId; owner; title; config; updatedAt }
// POST /api/pages/list|publish|unpublish, POST /api/images {data: base64}
// GET  /api/public/page/<id>, GET /api/public/image/<id>
```
- [ ] Test trên SQLite trong bộ nhớ: đăng lại giữ mã; ngừng rồi đăng tạo mã mới; người khác không sửa được, `admin` thì được; trống, có Mật khẩu, >200 KB, >100 trang bị từ chối; ảnh giả dạng, SVG, >5 MB, >500 bị từ chối; bản công khai không có `owner`/`itemId`.
- [ ] Ghi nhật ký cho đăng/cập nhật/ngừng mà không tăng `version` nghiệp vụ. Phục hồi thêm hai bảng, nhận cả bản sao cũ. Commit `feat: store published pages and images`.

### Task 4: Xuất bản từ trình thiết kế

**Files:** Create `PublishControls.tsx`, `PublishedPages.tsx`; Modify `api.ts`, `index.tsx`, `Editor.tsx`; Test `publish.test.tsx`

- [ ] Test (giả `fetch`): khóa nút khi chưa lưu; cảnh báo widget nhập liệu; nhãn "Đang đăng"/"Có thay đổi chưa đăng"; ngừng đăng có xác nhận; xóa giao diện đang đăng thì ngừng đăng trước, lỗi thì không xóa; tab Trang đã đăng hiện cả trang không còn nháp; cảnh báo khi link là localhost.
- [ ] Cài đặt. Commit `feat: publish interfaces from the designer`.

### Task 5: Trang khách, kiểm thử trình duyệt, tài liệu

**Files:** Create `src/features/public/index.tsx`; Modify `src/main.tsx`, `workshop.test.mjs`, `README.md`

- [ ] `/p/<mã>` được chọn trước `App` nên không gọi `/api/state`; tải chậm (lazy). Trạng thái không tồn tại, mất mạng kèm Thử lại; `noindex`; tiêu đề tab.
- [ ] Kịch bản Chrome theo mục "Kiểm thử cần có" của spec; phục hồi bản sao cũ và mới.
- [ ] README: widget nội dung, ảnh, xuất bản, giới hạn mạng. Chạy toàn bộ build, lint, test. Commit `feat: show published pages to customers`.
