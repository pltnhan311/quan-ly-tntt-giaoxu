# Tối ưu điện thoại cho PWA (hướng A)

## Mục đích
GLV điểm danh và nhập điểm ngay tại lớp bằng điện thoại. App đã là PWA cài được; việc cần làm là giao diện dùng tốt ở màn hình nhỏ (khổ iPhone 390px). Không lên store, không viết app riêng.

## Mục tiêu / không làm
- Mục tiêu: hết tràn ngang; Điểm danh và Điểm số làm kỹ nhất; nút chạm được (≥44px); máy tính giữ nguyên.
- Không làm đợt này: bottom navigation, offline ghi điểm danh, chức năng mới.
- Thất bại nếu: giao diện máy tính bị đổi, hoặc dữ liệu điểm danh/điểm số lưu khác trước.

## Hướng đã chọn
- A. PWA + responsive (chọn). B. Capacitor lên store (phí, cần Mac, chờ duyệt). C. Viết lại native (quá tốn). Chủ dự án chọn A.
- Dưới `md` (768px, cùng mốc `useIsMobile` của sidebar shadcn) render dạng thẻ; từ `md` trở lên giữ bảng như hiện tại. Chỉ render một trong hai (không ẩn bằng CSS) để không nhân đôi ô nhập.

## Thiết kế
1. Sửa tràn ngang: `SidebarInset` thêm `min-w-0` (flex-1 không co lại khi bảng rộng).
2. Chạm: nút, ô nhập, ô chọn cao 44px dưới `md`, 40px từ `md` (sửa trong component gốc).
3. Thẻ thống kê: dưới `md` xếp 2 cột, thẻ gọn hơn (padding 16px, số 24px).
4. Điểm danh (điện thoại):
   - Mỗi em một thẻ: số thứ tự + tên đầy đủ; nút bật/tắt "Thánh lễ"; hàng 3 nút to Có mặt / Vắng / Có phép có chữ; ghi chú mở khi bấm "Thêm ghi chú" (hiện sẵn nếu đã có ghi chú).
   - Xem (đã lưu): tên + badge Thánh lễ + badge Giáo lý, ghi chú bên dưới.
   - Khi đang điểm danh: thanh dưới cùng dính đáy màn hình có Hủy / Lưu.
5. Điểm số (điện thoại):
   - Ô chọn lớp, học kỳ, nút Nhập điểm lên trước thẻ thống kê.
   - Mỗi em một thẻ: tên, rồi lưới các ô Kiểm tra n / Cuối kỳ / ĐTB có nhãn; ô nhập bật bàn phím số (`inputMode="decimal"`). Cả năm: 3 ô ĐTB.
   - Khi đang nhập: thanh Hủy / Lưu điểm dính đáy.
6. Đợt sau (sau khi chủ dự án xem): Đoàn viên, Giáo lý viên, Người dùng, Báo cáo dạng thẻ.

## Để người làm quyết
Khoảng cách, cỡ chữ chi tiết theo design-system.md; kiểm tra bằng ảnh chụp 390px và 1440px.
