# Orbit · Quản lý xưởng gỗ nội thất

Ứng dụng nội bộ chạy trên một máy, dùng React, Ant Design, Vite và SQLite tích hợp trong Node 24. Khởi động cả giao diện và API bằng cùng một lệnh. Không đưa Vite lên Internet hoặc chỉ chép thư mục dist lên máy chủ tĩnh.

## Chạy trên Windows

Trong PowerShell tại D:\Project, chọn Node 24. Nếu nvm trên máy này chưa có phiên bản mặc định, chạy dòng đầu.

```powershell
$env:Path="D:\nvm\installs\v24.24.0;$env:Path"
npm.cmd run dev
```

Mở địa chỉ Local in trong terminal. Tên đăng nhập là `admin`. Nếu chưa cấu hình biến môi trường `ADMIN_PASSWORD`, terminal in mật khẩu ngẫu nhiên ở dòng `Orbit | admin | …` mỗi lần khởi động. Không chia sẻ terminal hoặc đưa mật khẩu vào mã nguồn. Phiên kết thúc khi khởi động lại máy chủ.

Khi cài trên máy mới chạy `npm ci` trước. Dùng `npm run lint`, `npm run build` và `npm test` để kiểm tra. Kiểm thử dùng Chrome trên máy, localhost và SQLite trong bộ nhớ.

## Bố trí nội thất 2D/3D

Mở **Kỹ thuật → Bố trí nội thất 2D/3D** tại `/admin/engineering/planner`. Nguồn tham khảo và mã tích hợp từ [Phamhuycoca/interior-planner](https://github.com/Phamhuycoca/interior-planner) nằm trong `src/features/engineering/planner/`. Xem [hướng dẫn trình thiết kế](src/features/engineering/planner/README.md) để biết cách chỉnh phòng, thêm cửa, vách, vật liệu và mô hình GLB.

1. Tạo công trình bên Kinh doanh trước khi lưu hồ sơ. Bạn vẫn có thể vẽ và xuất JSON khi chưa tạo công trình.
2. Chọn mẫu phòng và nhập kích thước theo mm. Kéo nội thất từ thư viện hoặc nhấp để đặt, nhấn R để xoay. Chọn Toàn màn hình nếu cần thêm diện tích. Chế độ 3D cần WebGL 2.
3. Bấm **Lưu vào công trình**, chọn công trình, đặt tên rồi lưu thông tin. Orbit tạo một hồ sơ bản vẽ có tệp JSON tối đa 10 MB. Mở **Kỹ thuật → Thiết kế & bản vẽ → Mở 2D/3D** để xem và lưu thành phiên bản mới. Bản đã lưu vẫn được giữ nguyên.
4. Menu **Dự án** bên trong trình thiết kế hỗ trợ mở và lưu tệp trên máy. Bản nháp, mẫu riêng, mô hình GLB nằm trong trình duyệt, tách theo tên tài khoản. Bản sao SQLite chứa JSON đã lưu vào công trình nhưng không bao gồm GLB. Máy khác cần nhập lại mô hình. Tránh dùng chung hồ sơ trình duyệt cho dữ liệu nhạy cảm.

Trình thiết kế dùng chung React 19, Vite, TypeScript và package.json với Orbit. Router tải component khi vào màn hình. Chạy `npm run dev` để phát triển và `npm run build` để biên dịch toàn bộ ứng dụng. Chạy `npm run test:planner` để kiểm tra riêng các chức năng thiết kế.

## Định tuyến

Ứng dụng dùng React Router với `BrowserRouter`. Mỗi chức năng có đường dẫn `/admin/<nhóm>/<mã-chức-năng>` theo mã trong cấu hình. Ví dụ, `staffReport` trở thành `staff-report`.

| Màn hình | Đường dẫn |
|---|---|
| Đăng nhập | `/login` |
| Tổng quan | `/admin` |
| Khách hàng | `/admin/sales/customer` |
| Báo giá | `/admin/sales/quote` |
| Lệnh sản xuất | `/admin/production/job` |
| Nhập xuất tồn | `/admin/inventory/movements` |
| Chấm công tổng hợp | `/admin/hr/staff-report` |

Khi xem chi tiết, URL có thêm `?id=<mã-bản-ghi>`. Người nhận liên kết cần đăng nhập và có quyền vào phân hệ. Nếu không có quyền, ứng dụng quay về tổng quan.

`src/router/paths.ts` tạo đường dẫn từ danh sách chức năng và báo cáo. `src/router/AppRoutes.tsx` xử lý phiên đăng nhập và điều hướng. Khi triển khai trên máy chủ khác, chuyển các đường dẫn giao diện về `index.html` khi tải lại trang, giữ riêng API và tệp tĩnh.

## Tổ chức mã nguồn

Mỗi màn hình có thư mục riêng trong `src/features`. Đăng nhập và tổng quan dùng `login/index.tsx` và `overview/index.tsx`. Các chức năng còn lại nằm dưới nhóm nghiệp vụ.

| Thư mục | Nội dung |
|---|---|
| `sales` | Khách hàng, công trình, báo giá, hợp đồng, đơn hàng |
| `products` | Danh mục, sản phẩm, chất liệu |
| `engineering` | Thiết kế, định mức, danh sách và sơ đồ cắt |
| `production` | Lệnh, công đoạn, kiểm tra, máy móc |
| `inventory` | Kho, vật tư, nhập xuất, chuyển kho, kiểm kê |
| `purchasing` | Nhà cung cấp, đề nghị, đơn mua, trả hàng |
| `delivery` | Giao hàng, lắp đặt, nghiệm thu, bảo hành |
| `finance` | Thu chi, công nợ, kết quả công trình |
| `hr` | Nhân viên, tổ đội, chấm công, lương |
| `system` | Doanh nghiệp, tài khoản, vai trò, nhật ký |

Ví dụ, sửa trạng thái báo giá trong `src/features/sales/quote/index.ts`, sửa công thức nhập xuất tồn trong `src/features/inventory/movements/index.ts` và sửa thuật toán cắt trong `src/features/engineering/layout/pack.ts`.

Các màn hình nhập liệu khai báo trường, trạng thái và chứng từ kế tiếp bằng `defineFeature`. Dấu `!` sau tên trường biểu thị trường bắt buộc. Đăng ký chức năng nhập liệu ở `src/model.ts` và báo cáo ở `src/reports.ts`. Giữ nguyên mã chức năng khi đổi tên thư mục vì dữ liệu SQLite dùng mã đó. Thư mục `src/shared` chứa khung quản trị, biểu mẫu, bảng và các hàm dùng chung.

## Bắt đầu nhập liệu

1. Vào Hệ thống để khai báo doanh nghiệp, tài khoản và xem phạm vi 6 vai trò. Tài khoản nhân viên đổi mật khẩu bằng nút tên người dùng. Khi quên mật khẩu, quản trị viên đặt lại trong màn hình Tài khoản.
2. Tạo kho và vật tư trước khi nhập kho. Khai báo sản phẩm, đơn vị, kích thước mm, bảng giá và định mức. Tồn đầu kỳ được ghi bằng phiếu nhập. Phiếu kiểm kê ghi nhận số đếm, dùng menu ba chấm để tạo phiếu điều chỉnh.
3. Tạo khách hàng, công trình, báo giá. Bấm Thêm hạng mục và chọn sản phẩm. Diện tích tính theo dài × rộng, thể tích dùng thêm chiều cao. Giá cuối bằng tổng dòng sau giảm giá cộng phụ phí, sau đó tính VAT. Bấm Xem để in hoặc lưu PDF.
4. Dùng nút ba chấm trên chứng từ để tạo hợp đồng, đơn hàng, phiếu thu, lệnh sản xuất hoặc giao hàng. Chứng từ mới sao chép thông tin tại thời điểm tạo. Kiểm tra lại ngày, số lượng, giá và trạng thái trước khi lưu.
5. Khai báo công đoạn trong Sản xuất, chọn Tạo việc theo công đoạn trên lệnh. Dùng Kanban theo trạng thái hoặc Gantt theo ngày bắt đầu và hạn. Mở chi tiết để in QR, dùng máy quét dạng bàn phím vào ô tìm mã trên thanh công cụ để mở lại.
6. Trong Kỹ thuật, xuất Excel từ Danh sách cắt để có mẫu nhập. Giữ nguyên cột, điền mã vật tư và mã liên kết như trên danh sách, bỏ trống cột mã đầu tiên. Mỗi lần nhập tạo chi tiết mới. Sơ đồ cắt gom tất cả dòng cùng vật tư và độ dày, xếp theo hàng. Kiểm tra chiều vân và khổ thực trước khi gia công.
7. Tạo đơn mua rồi lập phiếu nhập và phiếu chi từ đơn mua. Công nợ khách hàng dựa trên phiếu thu liên kết đơn hàng. Công nợ nhà cung cấp dựa trên đơn mua trừ trả hàng và phiếu chi liên kết. Ghi công trình trên phiếu chi để báo cáo dự kiến đúng phạm vi. Giá trị đơn trừ phiếu chi chưa tính các chi phí chưa ghi nhận.
8. Nhập chấm công, lương khoán và tạm ứng. Khi tạo bảng lương, chọn người và tháng rồi bấm tổng hợp. Điền đơn giá tăng ca, thưởng và khấu trừ. Duyệt lương không tự sinh phiếu chi.
9. Báo cáo nằm trong từng nhóm nghiệp vụ. Nhắc hạn hiện trong giao diện. Dữ liệu mới từ máy khác cần tải lại trang. Máy chủ từ chối ghi nếu phiên bản dữ liệu đã cũ.

## Sao lưu và phục hồi

Dữ liệu và tệp đính kèm nằm trong `.orbit/workshop.db`. Bảo vệ cả thư mục và các bản sao vì có thông tin khách hàng, lương và thông tin đăng nhập đã băm. Hệ thống → Nhật ký hệ thống → Sao lưu SQLite tạo bản sao cùng thư mục. Lưu thêm bản sao ở nơi an toàn ngoài máy.

Phục hồi khi đã dừng máy chủ. Thay số trong tên ví dụ bằng tên tệp đã tạo. Lệnh đầu kiểm tra, lệnh sau thay dữ liệu và tự lưu bản trước khi thay.

```powershell
node restore.mjs backup-123456789.db
node restore.mjs backup-123456789.db --confirm
```

## Phạm vi hiện tại

Bản dùng thử nội bộ cho xưởng nhỏ. Mỗi chứng từ có trường liên kết hỗ trợ một tệp tối đa 10 MB. Phân quyền theo nhóm màn hình. Chưa có phân quyền từng thao tác, cổng duyệt riêng cho khách, ký số, kết nối CNC, Zalo, email, ứng dụng quét camera hay đồng bộ kế toán. Cần kiểm thử quy trình với dữ liệu của xưởng và triển khai máy chủ riêng trước khi sử dụng chính thức.
