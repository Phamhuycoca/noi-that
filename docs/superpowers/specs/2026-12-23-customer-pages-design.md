# Trang cho khách xem, dựng từ component

## Mục đích
Xưởng nội thất dùng trình thiết kế giao diện hiện có (Hệ thống → Cấu hình giao diện) để ghép component và widget thành trang giới thiệu, rồi gửi link cho khách hàng xem mà không cần đăng nhập. Hiện trình thiết kế chỉ có 13 widget nhập liệu và chỉ lưu trong trình duyệt của người thiết kế, nên khách chưa xem được gì.

## Người dùng đã quyết định
- Khách **xem** trang; không gửi dữ liệu.
- Mở rộng trình thiết kế hiện có, không dùng thư viện dựng trang khác.
- Thêm widget Ant Design để trình bày nội dung (danh sách bên dưới đã được đưa cho người dùng trước khi họ đồng ý).

## Mục tiêu
1. Thêm 14 widget nội dung, dùng được trong cả component lẫn giao diện, kéo thả và đổi kích thước như widget hiện có.
2. Xuất bản một giao diện thành link công khai, cập nhật và ngừng đăng.
3. Trang khách đẹp trên điện thoại và máy tính, không lộ dữ liệu khác của xưởng.
4. Component, giao diện và tệp JSON đã có vẫn mở được.

## Không làm
- Khách gửi biểu mẫu, tài khoản khách, màn hình phản hồi.
- Lấy dữ liệu tự động từ danh mục sản phẩm, báo giá hay công trình.
- Widget chứa widget khác (Tab, bố cục lồng nhau).
- Triển khai máy chủ riêng hoặc HTTPS. Khách chỉ mở được link khi máy của họ tới được máy đang chạy Orbit.
- Đồng bộ bản nháp lên máy chủ: bản nháp vẫn nằm trong trình duyệt theo tài khoản.
- Thống kê lượt xem, tối ưu tìm kiếm.

## Điều tuyệt đối tránh
- Sửa nháp làm trang khách thay đổi khi chưa bấm cập nhật.
- API công khai trả về bất cứ thứ gì ngoài nội dung trang đã đăng và ảnh.
- Nội dung người thiết kế nhập chạy được như mã (HTML, biểu thức Formily, link `javascript:`).

## Ràng buộc
- React 19, Ant Design 6, dnd-kit, Formily, SQLite của Node 24; máy chủ là middleware trong `vite.config.ts`. Không thêm thư viện. Tránh API antd đã đánh dấu deprecated.
- Giữ khóa `orbit:interfaces:v2:<user>` và `version: 1` của cấu hình; trường mới là tùy chọn.
- Giới hạn cũ giữ nguyên: 100 widget mỗi cấu hình (gồm widget trong khối), chiều cao 32–800 px, tệp JSON 200 KB.
- Chữ trên màn hình bằng tiếng Việt.

## Các cách đã cân nhắc
1. **Mở rộng trình thiết kế hiện có (người dùng chọn).** Một cách dùng duy nhất, component cũ dùng được ngay; bố cục vẫn bám lưới và chưa lồng nhau.
2. **Thư viện dựng trang có sẵn.** Lồng nhau được, nhưng có hai trình thiết kế và phải làm lại component.

## Widget nội dung
Bảng bên trái chia thành hai nhóm **Nội dung** và **Nhập liệu**. Widget nội dung không có tên trường dữ liệu, gợi ý hay bắt buộc; thay vào đó là nội dung riêng. Widget mới có nội dung mẫu bằng tiếng Việt để thấy ngay hình dạng.

| Widget | Nội dung chỉnh được | Rộng mặc định |
|---|---|---|
| Tiêu đề | chữ, cấp 1–3, căn trái/giữa/phải | cả hàng |
| Đoạn văn | chữ nhiều dòng (giữ xuống dòng), căn lề | cả hàng |
| Thông báo | tiêu đề, mô tả, loại (thông tin/thành công/cảnh báo/lỗi) | cả hàng |
| Nhãn | danh sách nhãn, một màu | thường |
| Ảnh | ảnh, mô tả ảnh, cách hiện (lấp đầy/hiện trọn) | thường |
| Băng ảnh trượt | 1–10 ảnh kèm mô tả, tự chạy bật/tắt | cả hàng |
| Thẻ sản phẩm | ảnh, tên, giá (chữ tự do), mô tả, link tùy chọn | thường |
| Bảng | 1–8 cột, tối đa 50 hàng, ô là chữ | cả hàng |
| Bảng thông số | tối đa 30 cặp tên–giá trị | cả hàng |
| Số liệu | nhãn, giá trị (chữ), đơn vị | thường |
| Các bước | tối đa 10 bước gồm tên và mô tả; bước hiện tại tùy chọn | cả hàng |
| Hỏi đáp thu gọn | tối đa 20 cặp câu hỏi–trả lời | cả hàng |
| Nút | chữ, link, kiểu chính/thường, căn lề | thường |
| Đường kẻ | chữ giữa đường kẻ, tùy chọn | cả hàng |

"Thường" là 6/12 trong component và một cột trong giao diện.

- **Chiều cao:** Ảnh, Băng ảnh và ảnh trong Thẻ sản phẩm nhận chiều cao đã đặt (mặc định 240 px, ảnh không bị méo). Đoạn văn và Bảng dài hơn chiều cao đã đặt thì trang giãn theo, không cắt nội dung. Widget nội dung khác chỉ giãn khung.
- **Link:** chỉ nhận `http://`, `https://`, `tel:`, `mailto:`. Link web mở tab mới với `noopener noreferrer`. Sai định dạng thì báo ngay tại ô nhập; khi đọc cấu hình thì từ chối.
- **Độ dài:** chữ ngắn 200 ký tự, chữ dài 5.000 ký tự. Mọi nội dung hiển thị dạng chữ thuần.
- **Nhãn thẻ trong trình thiết kế:** lấy từ nội dung chữ đầu tiên của widget, nếu trống thì dùng tên loại.

## Ảnh
- Tải từ máy ngay trong bảng thuộc tính. Nhận JPEG, PNG, WebP; tối đa 5 MB mỗi ảnh; kiểm tra bằng byte đầu tệp, không tin phần mở rộng. Không nhận SVG.
- Ảnh lưu trong SQLite, bảng riêng, mã ngẫu nhiên 128 bit trở lên. Cấu hình chỉ chứa mã ảnh, không chứa URL ngoài hay base64.
- Ai có mã đều xem được ảnh; cần như vậy để nháp, xem trước và trang khách dùng chung. Bảng thuộc tính ghi rõ: "Ảnh tải lên có thể xem được bằng link. Không dùng ảnh riêng tư."
- Tối đa 500 ảnh toàn hệ thống. Chưa có chức năng xóa ảnh, vì nháp nằm ở trình duyệt nên máy chủ không biết ảnh nào còn dùng. Đầy thì báo lỗi rõ ràng.
- Ảnh không còn trên máy chủ thì hiện khung xám có mô tả ảnh.

## Xuất bản
- Chỉ tài khoản có quyền nhóm Hệ thống. Máy chủ kiểm tra quyền, không dựa vào giao diện.
- Chỉ xuất bản **giao diện**, không xuất bản component. Dùng bản đã lưu; còn thay đổi chưa lưu thì nút xuất bản bị khóa kèm lý do.
- Trên thẻ giao diện trong danh sách và trong trình thiết kế: **Xuất bản** → hiện link `/p/<mã>` kèm nút sao chép và mở thử. Mã ngẫu nhiên 128 bit trở lên.
- Đã đăng: hiện nhãn "Đang đăng", hoặc "Có thay đổi chưa đăng" khi bản lưu khác bản đăng. Nút **Cập nhật bản đăng** giữ nguyên link. **Ngừng đăng** hỏi xác nhận, link hết hiệu lực ngay; đăng lại tạo link mới.
- Trang có widget nhập liệu: cảnh báo "Khách điền vào các ô nhập liệu cũng không gửi đi đâu" và cho chọn tiếp tục. Trang có ô Mật khẩu: không cho đăng. Trang trống: không cho đăng.
- Trang đăng gắn với tài khoản và mã giao diện. Xóa giao diện đang đăng: hỏi xác nhận, ngừng đăng trước rồi mới xóa; ngừng đăng lỗi thì không xóa. Nhân bản giao diện không nhân bản việc đăng.
- Tab mới **Trang đã đăng** liệt kê trang của tài khoản hiện tại, kể cả khi nháp không còn trong trình duyệt này: tên, thời điểm cập nhật, link, sao chép, ngừng đăng. Quản trị viên `admin` thấy trang của mọi tài khoản.
- Máy chủ dùng cùng hàm kiểm tra cấu hình với trình thiết kế. Tối đa 200 KB mỗi trang, 100 trang.
- Xuất bản, cập nhật, ngừng đăng được ghi vào Nhật ký hệ thống. Không làm tăng phiên bản dữ liệu nghiệp vụ theo cách khiến người khác đang nhập liệu bị báo xung đột.

## Trang khách
- `/p/<mã>`, mở không cần đăng nhập và không gọi API nội bộ. Người đang đăng nhập cũng thấy đúng trang khách.
- Chỉ có nội dung trang: không menu, không nút "Kiểm tra biểu mẫu". Tên giao diện là tiêu đề tab trình duyệt, không tự hiện trong trang (muốn có thì dùng widget Tiêu đề).
- Rộng theo kích thước giao diện đã đặt, nếu chưa đặt thì tối đa 1100 px, canh giữa. ≤700px xếp một cột; Bảng rộng cuộn ngang bên trong.
- Tên khối hiện thành tiêu đề như bản xem trước hiện nay.
- Link sai hoặc đã ngừng đăng: "Trang này không tồn tại hoặc đã ngừng đăng." Mất kết nối: thông báo riêng và nút Thử lại.
- Có `noindex`. API công khai chỉ trả tiêu đề và cấu hình, không trả tên tài khoản hay mã nội bộ.

## Dữ liệu và sao lưu
- Hai bảng SQLite mới cho trang đã đăng và ảnh. Tạo khi khởi động nếu chưa có.
- Bản sao lưu đã gồm cả hai vì sao chép toàn bộ tệp. `restore.mjs` phải phục hồi thêm hai bảng này, và vẫn nhận bản sao cũ chưa có chúng (khi đó hai bảng thành trống, thông báo điều này trước khi xác nhận).
- Lưu ý đã biết: đổi máy hoặc xóa dữ liệu trình duyệt làm mất bản nháp, nhưng trang đã đăng vẫn chạy.

## Bổ sung sau khi reviewer đọc (quyết định của người thiết kế)
- **Địa chỉ link.** Orbit mặc định chỉ nghe trên `localhost`; thay đổi này không tự mở app ra mạng. Link dùng địa chỉ đang mở trên trình duyệt; nếu là `localhost`/`127.0.0.1` thì cảnh báo "Link này chỉ mở được trên máy này". README hướng dẫn mở trong mạng xưởng bằng `npm run build` rồi `npm run preview -- --host`, kèm lưu ý trang đăng nhập nội bộ cũng mở ra mạng đó. Không dùng `npm run dev` cho khách.
- **Nội dung trong khối.** Trong giao diện, chọn khối thì bảng thuộc tính cho chọn từng widget nội dung bên trong và sửa **nội dung** của nó. Kích thước, thứ tự và widget nhập liệu trong khối vẫn chỉ sửa ở component. Nhờ vậy một component thẻ dùng lại được cho nhiều sản phẩm.
- **Chủ trang.** Lưu theo mã tài khoản (`admin` là trường hợp riêng), nên đổi tên đăng nhập không mất trang. Khóa hoặc xóa tài khoản không tự gỡ trang; `admin` ngừng đăng được mọi trang.

## Kiểm thử cần có
- Cấu hình: từng widget đi trọn vòng xuất–nhập, giới hạn, link nguy hiểm, bản cũ.
- Máy chủ: phân quyền, ảnh giả dạng, quá cỡ, API công khai không lộ dữ liệu, ngừng đăng có hiệu lực ngay.
- Trình duyệt thật: dựng trang bằng kéo thả, tải ảnh, xuất bản, mở bằng phiên chưa đăng nhập ở khổ máy tính và 390 px, sửa nháp không đổi trang khách, cập nhật, ngừng đăng.
- Phục hồi từ bản sao cũ và mới.

## Để người thực hiện quyết định
Hình dạng kiểu dữ liệu, tên API và bảng, cách tách tệp, cách giảm dung lượng tải cho trang khách, kiểu dáng chi tiết theo màu và phông của Orbit.
