# Thay màn hình thiết kế bằng Designable

## Mục đích

Người dựng giao diện muốn làm việc trong trình thiết kế Designable quen thuộc của
hệ Formily: kéo widget từ khung bên trái, thấy trang đúng như khách sẽ thấy, có
khung chọn, vạch chèn, cây cấu trúc và khung thuộc tính bên phải.

## Phạm vi

- Thay màn hình thiết kế của cả giao diện và component.
- Giữ nguyên thư viện, 14 widget nội dung, xuất bản, liên kết khách hàng và định
  dạng dữ liệu đã lưu. Trang đã xuất bản không bị ảnh hưởng.
- Không có công thức, reactions hay chọn nhiều widget. Trang khách xem không bao
  giờ được chạy mã do người dựng nhập, nên các phần đó của Designable không được
  nạp vào.

## Các cách đã cân nhắc

| Cách | Được | Mất |
| --- | --- | --- |
| **A. Thay màn hình thiết kế, giữ dữ liệu (đã chọn)** | Giao diện Designable, mọi bản lưu và trang đã đăng vẫn chạy, có thể quay lại trình cũ | Phải viết lớp đồng bộ giữa hai bên |
| B. Chuyển hẳn sang Designable, kể cả dữ liệu | Dùng nguyên bộ công cụ của họ | Phải chuyển đổi dữ liệu và viết lại trang khách; mở đường cho công thức |
| C. Thêm một màn hình Designable riêng | Ít rủi ro nhất | Hai trình thiết kế song song, dễ nhầm |

Gói `@designable/*` gốc dừng ở React 17 và antd 4. Dự án dùng bản
`@designable-next/*` 0.1.0-alpha.0 cho React 19 và antd 6, ghim đúng phiên bản.
Đây là bản alpha do một người duy trì.

## Thiết kế

- **Cấu hình là nguồn dữ liệu duy nhất.** Lịch sử hoàn tác, nhập/xuất, lưu và
  xuất bản vẫn làm việc trên `DesignerConfig`. Cây Designable chỉ giữ thứ tự và
  mã của các widget; nội dung được tra từ cấu hình theo mã.
- **Cây sang cấu hình:** khi thả, chuyển chỗ, nhân bản hoặc xóa trong Designable,
  lớp đồng bộ dựng lại danh sách widget. Nút lạ trở thành widget mới, component
  hoặc bản sao. Vượt 100 widget thì báo và trả cây về như cũ.
- **Cấu hình sang cây:** hoàn tác, nhập tệp hoặc nút trên màn hình cập nhật cây
  sau mỗi lần vẽ.
- **Component đã lưu** đặt trong giao diện là một khối nguyên vẹn, như trước.
- **Khung thuộc tính** dùng các biểu mẫu tiếng Việt sẵn có. Không dùng
  `react-settings-form` vì nó kéo theo monaco và ô nhập biểu thức.
- **Phím tắt** chỉ có tác dụng trong vùng thiết kế: Delete, Ctrl+Z, Ctrl+Y,
  Ctrl+D, Alt+mũi tên. Bộ phím tắt của Designable bắt phím trên cả trang nên bị bỏ.
- Trang khách xem không nạp Designable.

## Rủi ro

- Bản alpha có thể ngừng phát triển. Phần phụ thuộc nằm gọn trong lớp đồng bộ và
  màn hình thiết kế, nên có thể thay lại mà không đụng dữ liệu.
- Designable kéo thả bằng chuột. Trên màn hình cảm ứng và bàn phím, dùng nút `+`
  và các nút Đưa lên / Đưa xuống.
