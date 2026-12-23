# Component nhiều widget, kéo đổi kích thước

## Mục đích
Người dùng tạo sẵn các khối nhập liệu (ví dụ "Thông tin khách hàng") gồm nhiều widget Ant Design, kéo đổi chiều rộng và chiều cao từng widget, rồi dùng lại khối đó ở nhiều giao diện. (Mục đích dùng lại là suy luận của người thiết kế, đã nêu cho người dùng trước khi duyệt.)

## Mục tiêu
- Màn hình Tạo component: kéo hoặc bấm + để **thêm** widget, không thay widget cũ; đổi thứ tự, nhân bản, xóa, hoàn tác.
- Kéo góc widget để đổi rộng (bám lưới 12 cột) và cao (px); nhập số ở bảng bên phải; dùng được phím mũi tên.
- Switch, Checkbox, Rate: chỉ khung giãn, widget giữ nguyên cỡ.
- Thêm component vào giao diện tạo **một khối**: di chuyển, nhân bản, xóa cả khối; giữ bố cục bên trong; là bản sao độc lập với mã/tên trường mới.
- Xem trước và Formily Schema dùng đúng kích thước đã đặt.
- Component và giao diện đã lưu vẫn mở được.

## Không làm
- Đặt vị trí tự do theo pixel.
- Widget ngoài 13 control nhập liệu hiện có (nút, bảng, tab...).
- Cập nhật ngược: sửa component không làm đổi các khối đã thêm vào giao diện.
- Khối lồng khối.

## Ràng buộc
- Dữ liệu vẫn ở `orbit:interfaces:v2:<user>`; trường mới là tùy chọn để bản lưu cũ hợp lệ.
- Tối đa 100 widget mỗi cấu hình, tính cả widget trong khối. Tên trường duy nhất trong toàn cấu hình.
- Trên điện thoại (≤700px) widget xếp một cột.

## Các cách đã cân nhắc
1. **Bám lưới 12 cột, cao tự do (đã chọn).** Luôn thẳng hàng, tự co trên điện thoại, dùng lại cơ chế kéo thả hiện có. Không đặt được ở vị trí bất kỳ.
2. **Tự do theo pixel.** Linh hoạt hơn nhưng dễ lệch, chồng nhau và cần bố cục điện thoại riêng.

## Quyết định của người thiết kế
- Giao diện giữ lưới 1–3 cột; khối mặc định chiếm toàn bộ hàng và kéo được chiều rộng theo cột. Lưới 12 cột chỉ dùng trong component và bên trong khối.
- Widget trong khối được sửa thuộc tính trong màn hình component, không sửa trực tiếp trong giao diện.
- Component cũ có một widget 1 cột được mở như widget rộng 12/12.
- Component chỉ có một widget khi thêm vào giao diện là widget rời như hiện nay, để vẫn sửa được nhãn tại chỗ; từ hai widget trở lên mới thành khối.
- Bỏ việc tự chuyển component nhiều trường thành giao diện khi tải; các mục đã được lưu thành giao diện thì giữ nguyên.
- Chiều cao 32–800px; bỏ trống là tự động.

## Để người thực hiện quyết định
Tên kiểu dữ liệu, cách tách tệp, kiểu dáng khối.
