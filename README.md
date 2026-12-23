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
| Trang cho khách | `/p/<mã>` |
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
| `public` | Trang khách xem, không cần đăng nhập |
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

## Cấu hình giao diện kéo thả

Màn hình mở bằng danh sách **Giao diện** và **Component của tôi**, có tìm kiếm, tạo mới, thiết kế, xem trước, nhân bản và xóa. Widget chia hai nhóm. **Nội dung** để trình bày cho khách xem: tiêu đề, đoạn văn, thông báo, nhãn, ảnh, băng ảnh trượt, thẻ sản phẩm, bảng, bảng thông số, số liệu, các bước, hỏi đáp thu gọn, nút, đường kẻ. **Nhập liệu** là control Ant Design: Input, Input.TextArea, Input.Password, InputNumber, Select, DatePicker, TimePicker, Checkbox, Checkbox.Group, Radio.Group, Switch, Slider và Rate. Vùng thiết kế hiển thị control thật; mở **Xem trước** để tương tác và kiểm tra dữ liệu bằng Formily.

**Tạo component** ghép một hoặc nhiều widget Ant Design thành mẫu dùng lại. Kéo widget từ bên trái hoặc bấm **+** để thêm; kéo góc widget để đổi chiều rộng (lưới 12 cột) và chiều cao (32–800 px), hoặc nhập số ở bảng bên phải. **Chiều cao tự động** bỏ chiều cao đã đặt. Công tắc, ô đánh dấu, đánh giá, nhóm chọn một, nhóm chọn nhiều và thanh trượt chỉ giãn phần khung. Trên màn hình hẹp, tay kéo bị ẩn và các widget xếp một cột.

Trong giao diện, kéo từ **Nội dung**, **Nhập liệu** hoặc **Component đã lưu**. Component nhiều widget được thêm thành **một khối**: di chuyển, nhân bản, xóa cả khối và giữ nguyên bố cục bên trong. Tên khối hiện thành tiêu đề trên biểu mẫu; xóa trống tên để ẩn. Component một widget được thêm thành widget rời để sửa tại chỗ. Mỗi lần thêm tạo bản sao độc lập với mã/tên mới, nên sửa component không làm đổi các khối đã thêm. Với widget nội dung trong khối, chọn khối rồi sửa chữ và ảnh ngay tại bảng bên phải; muốn đổi kích thước hoặc thứ tự, sửa component rồi thêm lại. **Lưu trường thành component** lưu cấu hình của widget đang chọn.

Thư viện hỗ trợ tối đa 200 mục, lưu theo tài khoản trong `orbit:interfaces:v2:<user>`. Cấu hình đơn của phiên bản trước tự xuất hiện trong danh sách và được chuyển sang định dạng thư viện khi lưu; bản lưu cũ được giữ lại. Quay về danh sách khi còn thay đổi chưa lưu sẽ yêu cầu xác nhận.

Vào **Hệ thống → Cấu hình giao diện** (`/admin/system/interface-designer`) bằng tài khoản có quyền Hệ thống. Kéo component từ thư viện vào vùng thiết kế hoặc bấm **+**; kéo chính widget để sắp xếp, vạch xanh tím cho biết chỗ sẽ thả; Escape để hủy. Màn hình thiết kế dùng Designable: bên trái có hai thẻ **Widget** và **Cấu trúc** (cây thành phần, cũng kéo để sắp xếp được), bên phải là **Thuộc tính** với các nút lên, xuống, nhân bản, xóa cho widget đang chọn. Phím tắt trong vùng thiết kế: Delete, Ctrl+Z, Ctrl+Y, Ctrl+D (nhân bản), Alt+↑/↓. Trên màn hình cảm ứng, dùng **+** và các nút lên/xuống vì Designable chỉ kéo bằng chuột.

Hỗ trợ ô văn bản, nhiều dòng, số, lựa chọn, ngày tháng và công tắc; chỉnh nhãn, tên trường, gợi ý, bắt buộc, chiều rộng và bố cục 1–3 cột. **Xem trước** dựng biểu mẫu và kiểm tra dữ liệu bằng Formily. **Lưu cấu hình** lưu riêng theo tài khoản trong localStorage của trình duyệt; bản nháp chưa đồng bộ lên máy chủ và chưa áp dụng vào các biểu mẫu nghiệp vụ hiện có. Lưu trước khi rời trang. **Xuất cấu hình / Nhập JSON** dùng để sao lưu và chuyển cấu hình, giới hạn 100 widget (tính cả widget trong khối), tệp tối đa 5 MB. Có hoàn tác và làm lại.

**Formily Schema** xuất schema dành cho lập trình viên; đăng ký các component cùng `Grid` và `Cell` như trong `src/features/system/interface/Renderer.tsx` khi tái sử dụng. Tệp schema không phải tệp cấu hình để nhập lại vào trình thiết kế. Dự án dùng `@formily/core`, `@formily/react` và adapter cộng đồng `@designable-next/formily-antd-v6` cho React 19 / Ant Design 6 (bản alpha); import trực tiếp các module CommonJS vì package chưa xuất bản thư mục ESM. Màn hình thiết kế dùng `@designable-next/core` và `@designable-next/react` (ghim đúng phiên bản alpha), nối với cấu hình trong `src/features/system/interface/designable/`; `designable.alias.ts` trỏ Vite và Vitest tới bản CommonJS của chúng. Dữ liệu lưu vẫn là cấu hình của Orbit, không phải schema của Designable. Phần công thức của Designable không được dùng. Kiểm thử tính năng: `npm run test:interface`.

### Đăng trang cho khách xem

1. Thiết kế giao diện, hoặc bấm **Tạo từ mẫu trang chủ** để có sẵn một trang chủ và thay các chỗ trong ngoặc vuông như `[Tên xưởng]`. Bấm **Lưu cấu hình** rồi **Xuất bản**. Orbit tạo link dạng `/p/<mã>`; ai có link đều xem được, không cần đăng nhập.
2. Sửa bản nháp không làm đổi trang khách đang xem. Lưu rồi bấm **Cập nhật bản đăng** để đưa thay đổi lên cùng link cũ.
3. **Ngừng đăng** làm link hết hiệu lực ngay; đăng lại sẽ có link mới. Xóa giao diện cũng ngừng trang của nó.
4. Tab **Trang đã đăng** liệt kê các trang của tài khoản, kể cả khi bản nháp nằm ở trình duyệt khác. Tài khoản `admin` thấy và ngừng được mọi trang. Chỉ vai trò có quyền Hệ thống mới đăng được.

Trang khách chỉ để xem: ô nhập liệu trên trang không gửi dữ liệu đi đâu. Không đăng được giao diện có ô mật khẩu. Trước khi đăng, Orbit liệt kê nút chưa có link, ảnh còn trống và chỗ còn trong ngoặc vuông. Ảnh nhận JPEG, PNG, WebP tối đa 5 MB và được bỏ thông tin kèm theo như vị trí GPS; ai có địa chỉ ảnh đều xem được, kể cả khi trang đã ngừng đăng. Giới hạn 100 trang, 500 ảnh, mỗi trang 200 KB. Trang và ảnh nằm trong SQLite nên có trong bản sao lưu; bản nháp thì không.

Link dùng địa chỉ đang mở Orbit. Mở bằng `localhost` thì link chỉ xem được trên máy đó. Để máy khác trong mạng nội bộ xem được, chạy `npm run build` rồi `npm run preview -- --host`, mở Orbit bằng địa chỉ mạng của máy và sao chép lại link. Cách này cũng mở màn hình đăng nhập nội bộ cho cả mạng đó, nên chỉ dùng trong mạng tin cậy và đặt `ADMIN_PASSWORD` mạnh. Không dùng `npm run dev` cho việc này và không đưa ra Internet; khách ở ngoài cần máy chủ riêng.

## Sao lưu và phục hồi

Dữ liệu và tệp đính kèm nằm trong `.orbit/workshop.db`. Bảo vệ cả thư mục và các bản sao vì có thông tin khách hàng, lương và thông tin đăng nhập đã băm. Hệ thống → Nhật ký hệ thống → Sao lưu SQLite tạo bản sao cùng thư mục. Lưu thêm bản sao ở nơi an toàn ngoài máy.

Phục hồi khi đã dừng máy chủ. Thay số trong tên ví dụ bằng tên tệp đã tạo. Lệnh đầu kiểm tra, lệnh sau thay dữ liệu và tự lưu bản trước khi thay.

```powershell
node restore.mjs backup-123456789.db
node restore.mjs backup-123456789.db --confirm
```

## Phạm vi hiện tại

Bản dùng thử nội bộ cho xưởng nhỏ. Mỗi chứng từ có trường liên kết hỗ trợ một tệp tối đa 10 MB. Phân quyền theo nhóm màn hình. Chưa có phân quyền từng thao tác, cổng để khách duyệt hoặc gửi thông tin, ký số, kết nối CNC, Zalo, email, ứng dụng quét camera hay đồng bộ kế toán. Cần kiểm thử quy trình với dữ liệu của xưởng và triển khai máy chủ riêng trước khi sử dụng chính thức.
