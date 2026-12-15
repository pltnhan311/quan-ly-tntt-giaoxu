# Thiết kế: chuẩn hóa design system (giao diện cam hổ phách)

Nhánh: `ui-ux-design-system`. Mẫu đã duyệt: trang tạm `/design-preview` (`src/pages/DesignPreview.tsx`, CSS `.theme-preview` cuối `src/index.css`).

## Mục đích

App quản lý TNTT Giáo xứ Xóm Chiếu đã xong phần logic. Giao diện hiện không thống nhất: 4 kiểu card dùng lẫn, 7 kiểu ô biểu tượng, nút cao 40/44/48px lẫn lộn, 5 cỡ tiêu đề card, hiệu ứng lúc có lúc không. Màu chủ đạo trong code là navy đậm, trong khi chủ dự án muốn **cam vàng** làm màu chủ đạo. Chủ dự án không có kinh nghiệm thiết kế và giao toàn bộ quyết định thiết kế; họ đã xem trang mẫu và duyệt ("quá hài lòng, không còn gì góp ý").

## Mục tiêu

- Mọi trang dùng chung một bộ màu, cỡ chữ, khoảng cách, bo góc, bóng và hiệu ứng như trang mẫu.
- Màu chủ đạo cam hổ phách; các màu khác chỉ dùng để báo trạng thái.
- Cảm giác mượt, êm, dịu mắt; ưu tiên trải nghiệm trên máy tính.
- Quy tắc được ghi lại để các trang làm sau tự theo.

## Không làm

- Không đổi logic, dữ liệu, quyền hay migration.
- Không thêm thư viện giao diện mới (giữ shadcn/ui + Tailwind hiện có).
- Không làm chế độ tối (`.dark` hiện không được bật ở đâu; để nguyên).
- Chưa tối ưu riêng cho điện thoại (chỉ giữ không vỡ bố cục); làm ở đợt sau.

## Không được xảy ra (anti-goals)

- "Spam màu": nhiều màu nền rực trong một trang (chủ dự án đã chê "lố lăng").
- Ngược lại, toàn xám, không có điểm nhấn (đã chê "xám xịt").
- Hiệu ứng lố: hiện lần lượt từng hàng, nảy, trễ lâu.
- Làm hỏng chức năng đang chạy khi đổi giao diện.

## Các cách đã cân nhắc

- **A. Chỉnh từ gốc rồi áp dụng dần từng trang (đã chọn).** Đổi token màu và component gốc, thêm component dùng chung, rồi sửa từng trang, mỗi trang một commit. Ít rủi ro, giữ shadcn.
- B. Làm lại toàn bộ bố cục và component một lượt: có thể đẹp hơn nhưng phải đụng 17 trang cùng lúc, khó kiểm soát lỗi.
- C. Đổi sang thư viện giao diện khác: tốn công, không đáng; loại.

## Quyết định thiết kế (theo trang mẫu đã duyệt)

### Màu (thay giá trị trong `:root`, lấy đúng từ `.theme-preview`)

| Token | HSL | Dùng cho |
|---|---|---|
| `--primary` | 30 92% 47% | nút chính, liên kết, mục đang chọn, viền focus (`--ring`) |
| `--secondary` | 36 90% 95% / chữ 26 75% 32% | nền mục đang chọn, ô biểu tượng, nút phụ, nhãn ngành |
| `--accent` | 36 90% 94% / chữ 26 75% 32% | **đổi nghĩa**: màu hover nhạt của shadcn (ghost, outline, menu). Không còn là màu vàng đậm |
| `--gold` | 42 95% 54% | điểm nhấn nhỏ (ngôi sao, huy hiệu) |
| `--background` | 40 45% 98% | nền trang kem rất nhạt |
| `--foreground` | 24 18% 16% | chữ màu than ấm (thay navy) |
| `--muted` / `--muted-foreground` | 38 30% 95% / 25 9% 45% | nền phụ, chữ phụ |
| `--border` / `--input` | 36 26% 90% / 36 20% 85% | viền mảnh |
| `--success` | 152 42% 36% | có mặt, đạt, đã lưu |
| `--warning` | 43 96% 48% / chữ 32 75% 24% | trễ, cần chú ý (vàng, tách khỏi cam chủ đạo) |
| `--destructive` | 4 66% 52% | vắng, xóa, lỗi |
| `--info` (mới) | 206 72% 46% | gợi ý, thông báo trung tính |
| `--radius` | 0.75rem | bo góc chung |
| Bóng | theo `.theme-preview` | rất nhẹ, tông ấm |

Màu nền trạng thái luôn ở dạng nhạt (`/10`, `/15`) với chữ cùng màu. Không dùng màu Tailwind thô (`bg-pink-100`...). Màu ngành (`src/lib/branches.ts`) chuyển sang dạng nhạt, dịu theo bảng trên.

### Bố cục

- **Sidebar sáng:** nền trắng (`bg-card`), viền phải mảnh, rộng 240px. Logo: ô cam đặc chữ trắng. Mục menu cao 36px, chữ 14px; mục đang chọn nền `secondary`, chữ `secondary-foreground` đậm, biểu tượng màu `primary`; hover nền `muted`. Nhãn nhóm chữ nhỏ màu phụ, không viết hoa. Cuối sidebar: avatar, tên, vai trò, đăng xuất. Giữ chức năng thu gọn.
- **Header dính trên cùng:** cao 64px, nền `background` mờ kính. Bên trái là đường dẫn "Nhóm menu › Tên trang". Bên phải để trống hoặc thao tác chung.
- **Tiêu đề trang nằm trong nội dung** (component `PageHeader`): tên trang 24px + một dòng mô tả, nút hành động bên phải. `MainLayout` vẫn nhận `title`/`subtitle` và hiển thị qua `PageHeader`, để các trang không phải sửa lời gọi.
- Vùng nội dung rộng tối đa khoảng 1200px, căn giữa, khoảng cách giữa các khối 24px.
- Bỏ nền gradient tròn ở góc phải trên và banner `gradient-hero`; banner Tổng quan chuyển sang kiểu sáng phù hợp.

### Thành phần

- **Nút:** cao 40px (`h-10`), bo `rounded-lg`. Mỗi khu vực một nút chính (`default`, cam); còn lại `secondary`, `outline` hoặc `ghost`. Bỏ ép `h-11`/`h-12` ở các trang. Biến thể `gold`/`hero` không dùng nữa (đổi sang `default`).
- **Card:** nền trắng, viền mảnh, bóng nhẹ, `rounded-xl`, đệm 24px (thẻ số 20px). Không còn card nền gradient (`variant="gold"`).
- **Tiêu đề khối:** 16px, đậm vừa, kèm mô tả 14px màu phụ.
- **Ô biểu tượng:** 40×40, `rounded-lg`, nền `secondary`, biểu tượng `primary`. Một kiểu duy nhất.
- **Thẻ số (StatTile):** nhãn 14px phụ, số 30px, chú thích 12px, ô biểu tượng bên phải; hover bóng đậm hơn một chút.
- **Nhãn trạng thái (Pill):** bo tròn, nền nhạt, chữ cùng màu; tông: neutral, brand, success, warning, danger, info.
- **Bảng:** đặt trong card không đệm; thanh tìm kiếm/lọc phía trên; hàng tiêu đề nền `muted/50`, chữ 12px phụ; hàng hover `muted/40`; avatar chữ cái đầu nền `secondary`; phân trang ở dưới.
- **Ô nhập, ô chọn, ô ghi chú:** cao 40px, `rounded-lg`, viền mảnh, focus viền cam.
- **Thông báo trong trang (SoftAlert):** nền nhạt theo tông, biểu tượng trái, tiêu đề + một dòng.
- **Trạng thái trống (EmptyState):** khung viền nét đứt, ô biểu tượng tròn, một câu giải thích, một nút hành động.
- **Đang tải:** khung xương (skeleton) đúng chỗ nội dung, màu `foreground/[0.07]`; vòng quay chỉ dùng trong nút đang lưu.
- **Hộp thoại:** `rounded-xl`, tiêu đề 18px, nút chính bên phải.
- **Tỷ lệ điểm danh:** thanh mảnh 6px; mốc màu giữ `src/lib/rate.ts` (≥80 xanh, ≥50 vàng, <50 đỏ).

### Hiệu ứng

- Vào trang: mờ dần + nhích 4px trong 220ms, chạy một lần cho cả vùng nội dung.
- Hover và đổi màu: 150ms.
- Không hiệu ứng lần lượt từng thẻ/hàng (bỏ mọi `animationDelay`).
- Tôn trọng `prefers-reduced-motion`.

### Chữ

Giữ Be Vietnam Pro (tiêu đề) và Noto Sans (nội dung). Cỡ: tiêu đề trang 24px, tiêu đề khối 16px, nội dung 14px, chú thích 12px.

## Thứ tự áp dụng

1. Token màu, bóng, bo góc trong `src/index.css` và `tailwind.config.ts` (thêm `info`); chỉnh component gốc `button`, `card`, `badge`, `input`, `select`, `textarea`, `table`, `tabs`, `dialog`, `alert-dialog`, `skeleton`.
2. Component dùng chung mới: `PageHeader`, `SectionCard`, `IconTile`, `StatTile`, `Pill`, `SoftAlert`, `EmptyState`, skeleton cho bảng/danh sách.
3. Bố cục: Sidebar, MobileMenu, Header, AppShell, MainLayout.
4. Từng trang, mỗi trang một commit để chủ dự án xem: Tổng quan, Đoàn viên, Điểm danh, Điểm số, Chi đoàn, Chi tiết chi đoàn, Giáo lý viên, Người dùng, Niên khóa, Lịch sinh hoạt, Tài liệu, Báo cáo, Cài đặt, Hồ sơ, Đăng nhập, Cài đặt ứng dụng, Không tìm thấy.
5. Xóa trang `/design-preview` và CSS `.theme-preview`; ghi quy tắc vào `.kiro/steering/design-system.md`.

## Quyết định người làm tự xử lý (đã ghi là quyết định của mình)

- Đổi nghĩa `--accent` thành màu hover nhạt: 22 chỗ đang dùng `bg/text/border-accent` và 23 chỗ `variant="gold"` phải rà và đổi sang `primary`/`secondary` cho đúng ý.
- `classes.schedule`, logic và route giữ nguyên; chỉ đổi giao diện.
- Chi tiết khoảng cách từng trang theo các quy tắc trên.

## Kiểm tra

Mỗi bước: `npx tsc -p tsconfig.app.json --noEmit`, `npx eslint` các file sửa, `npm run build`; chụp màn hình bằng Edge ẩn ở 1440×900 để tự soát trước khi đưa chủ dự án xem.
