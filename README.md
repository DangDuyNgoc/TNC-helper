# TNC ERP Helper (Chrome Extension)

Công cụ hỗ trợ thao tác hằng ngày trên `https://tnc.erp100.vn` (Oracle APEX), đóng gói độc lập (không cần Node.js hay bước build) để có thể copy nguyên thư mục sang máy PC công ty và dùng ngay.

## Cách cài đặt trên Chrome (máy cá nhân & máy PC công ty)

1. Mở Chrome và truy cập: `chrome://extensions`
2. Bật **Chế độ dành cho nhà phát triển (Developer mode)** ở góc trên bên phải.
3. Bấm **Tải tiện ích đã giải nén (Load unpacked)** và chọn thư mục `tnc-erp-helper`.
4. Ghim icon **TNC ERP Helper** lên thanh công cụ Chrome (bấm biểu tượng mảnh ghép Puzzle -> bấm ghim).
5. Mở trang `https://tnc.erp100.vn`, tải lại trang (`F5`) một lần, sau đó bấm icon **TNC ERP Helper** để mở Side Panel.

## Cách dùng công cụ "Soi trang" để lấy cấu trúc màn hình ERP

1. Mở đúng màn hình **Tạo Khuyến mãi** trên ERP (nếu tạo KM nằm trong cửa sổ Popup/Modal, hãy mở sẵn cửa sổ đó lên).
2. Trong Side Panel của **TNC ERP Helper**, chọn tab **Soi trang** -> bấm **Quét trang ERP hiện tại**.
3. Bấm **Tải JSON** (hoặc **Copy JSON**). File JSON đã tự động ẩn `session` trong URL để đảm bảo an toàn.
