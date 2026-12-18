# Design system (giao diện cam hổ phách)

Áp dụng cho mọi trang và component trong `src/`. Thiết kế đầy đủ: `docs/superpowers/specs/2026-12-15-design-system-design.md`. Chủ dự án đã duyệt kiểu này và không muốn "spam màu" lẫn "xám xịt": có màu cam làm điểm nhấn, còn lại sạch và dịu.

## Màu

- Token ở `:root` trong `src/index.css`. Chỉ dùng token, không dùng màu Tailwind thô (`bg-pink-100`, `text-blue-800`...).
- **Tương phản bắt buộc:** mọi cặp chữ/nền đạt tối thiểu 4.5:1 (WCAG AA). Đổi token thì đo lại (công thức WCAG/WebAIM).
- `primary` (cam hổ phách đậm `#B84F08`, hover `primary-hover` `#9C4106`, đậm hơn chứ không nhạt hơn): nút chính, icon mục menu đang chọn. Chữ trắng trên nền này đạt 5:1. Nút dùng `hover:bg-primary-hover`, không dùng `hover:bg-primary/90`.
- `link` / `ring` (navy `#2B3990` lấy từ chữ trên logo): màu chữ link (`text-link`) và viền focus bàn phím (3px, cách 2px; có sẵn trong component gốc và `:focus-visible` toàn cục). Riêng ô nhập (input, select, textarea): viền cam `primary` + quầng cam mờ 3px (`ring-primary/20`), không cách, không dùng navy.
- `secondary` (cam rất nhạt) + `secondary-foreground` (nâu cam đậm): nền mục đang chọn, ô biểu tượng, nút phụ, nhãn brand, liên kết chữ.
- `accent` là màu hover nhạt của shadcn (ghost, outline, menu). Không dùng `accent` để tô chữ hay nền nổi bật.
- `muted` / `muted-foreground` (xám nâu `#5B5650`, 7:1 trên nền kem): nền phụ, chữ phụ.
- Trạng thái chỉ ở dạng nhạt: `success` (có mặt, đạt), `warning` (trễ, cần chú ý), `destructive` (vắng, lỗi, xóa), `info` (gợi ý). Dùng `Badge` variant hoặc `Pill` tone, không tự pha.
- Màu ngành: `branchColor(name)` trong `src/lib/branches.ts` (hồng, xanh lá, xanh dương, vàng, nâu, đỏ, dạng nhạt).
- Mốc màu tỷ lệ điểm danh: `src/lib/rate.ts` (≥80 xanh, ≥50 vàng, <50 đỏ). Điểm: `ScoreBadge` / `rankOf`.
- Không gradient, không `shadow-gold`, không banner nền tối trong app. Ngoại lệ duy nhất: lớp phủ đen mờ dần trên ảnh để chữ trắng đọc được (trang đăng nhập).
- Logo: huy hiệu xứ đoàn `public/logo-xu-doan.png` (nền trong suốt). Dùng ở sidebar (40px) và trang đăng nhập (96px); icon PWA tạo từ logo này (bản maskable có lề an toàn).
- Ô nhập giữ nền trắng khi trình duyệt tự điền (CSS `:-webkit-autofill` toàn cục trong `index.css`).

## Bố cục

- `AppShell`: sidebar dùng component Sidebar của shadcn (`src/components/layout/AppSidebar.tsx`), sáng, rộng 240px, thu gọn còn icon có tooltip (nút ở header hoặc Ctrl/Cmd+B), trên điện thoại mở dạng sheet, header dính 64px với đường dẫn "Nhóm › Trang", nội dung `max-w-6xl`.
- Mỗi trang bọc trong `<MainLayout title subtitle actions>`; tiêu đề trang do `PageHeader` hiển thị. Tiêu đề trang trùng tên trên menu.
- Thanh tìm kiếm/lọc và nút đi kèm (Thêm, Import) nằm trong một card phía trên bảng.
- Khoảng cách giữa các khối: `space-y-6` / `gap-6` (thẻ số `gap-4`).

## Component dùng chung (`src/components/common/`)

- `PageHeader`, `SectionCard` (khối có tiêu đề 16px, icon, mô tả, actions), `IconTile`, `StatTile` (thẻ số; `tone="alert"` khi cần chú ý), `Pill`, `SoftAlert`, `EmptyState` (trang trống, đặt trong `Card variant="elevated" className="p-6"`), `ListSkeleton`, `FilterBar` (card lọc đầu trang), `Pager` (phân trang shadcn).
- Dùng component gốc `src/components/ui/*` (shadcn) đã chỉnh sẵn; không ghi đè chiều cao, bo góc, bóng ở trang.

## Mật độ thông tin

- Đầu một khối (card) chỉ có tiêu đề + một dòng mô tả (``CardDescription className="mt-1"``), nút hành động bên phải, căn giữa theo chiều dọc. Thông tin phụ gộp vào dòng mô tả, ngăn bằng " · ".
- Bộ lọc, công tắc, tab nằm trong card lọc phía trên trang, không chen vào đầu bảng.
- Không lặp lại thông tin đã có trong bộ lọc (ví dụ tên chi đoàn đang chọn).
- Công thức, giải thích dài: một dòng ``text-xs text-muted-foreground`` dưới bảng.
- Khoảng cách: 4–8px giữa các dòng chữ liên quan, 16px giữa các nhóm trong khối, 24px giữa các khối.
- Danh sách tên GLV phụ trách: mỗi người một badge `neutral` (nền xám ấm nhạt, không viền, chữ màu chính), tên đầy đủ. Mỗi thẻ chỉ một badge có màu (ngành); không lặp thông tin đã có trong bộ lọc (niên khóa). Nhãn đi kèm một dòng (vai trò, đã nghỉ) đặt ở dòng dưới tên để các hàng bảng đều nhau.
## Kích thước và chữ

- Nút, ô nhập, ô chọn cao 40px (mặc định). Không thêm `h-11`/`h-12`. Mỗi khu vực một nút chính; còn lại `outline`, `secondary`, `ghost`.
- Card `rounded-xl`, đệm 24px (thẻ số 20px). Variant: `elevated` cho khối chính, `interactive` cho thẻ bấm được, `flat` cho khối lồng.
- Ô biểu tượng một kiểu: 40px, `rounded-lg bg-secondary text-primary`.
- Chữ: tiêu đề trang 24px, tiêu đề khối 16px, nội dung 14px, chú thích 12px. Không dùng chữ nhỏ hơn 12px. Be Vietnam Pro cho tiêu đề, Noto Sans cho nội dung.

## Hiệu ứng

- Vào trang: một lần cho cả vùng nội dung (`page-enter`, 220ms) do `AppShell` lo. Hover/đổi màu 150ms.
- Không `animate-fade-in` trên từng thẻ, không `animationDelay`, không nảy/phóng to.
- Đang tải: `ListSkeleton`/`Skeleton` đúng chỗ nội dung; vòng quay chỉ trong nút đang lưu.

## Kiểm tra khi sửa giao diện

`npx tsc -p tsconfig.app.json --noEmit`, `npx eslint <file>`, `npm run build`, rồi chụp màn hình 1440×900 bằng Edge ẩn để tự soát trước khi đưa chủ dự án xem.

## Chế độ tối

- Tông tối ấm (tông 2 đã duyệt): nền nâu than `#2E2824`, card `#38322D`, cam sáng hơn bản ngày, chữ trên nút cam/đỏ/xanh là màu tối. Token nằm trong khối `.dark` của `src/index.css`; mọi cặp chữ đạt WCAG AA.
- Nút đổi giao diện ở header (`ThemeToggle`): Sáng / Tối / Theo máy, mặc định Sáng, lưu ở localStorage `tntt-theme` (next-themes, class `dark` trên `<html>`).
- Chỉ dùng token (`bg-card`, `text-muted-foreground`...), không viết cứng `bg-white`/`text-black`. Màu riêng (như badge ngành trong `src/lib/branches.ts`) phải có kèm biến thể `dark:`.
- Link và viền focus bàn phím ở chế độ tối là xanh tím nhạt (navy của logo quá tối trên nền tối).

## Điện thoại (PWA)

- Mốc điện thoại: dưới 768px (`useIsMobile` trong `src/hooks/use-mobile.tsx`). Dưới mốc này danh sách nhập liệu hiện dạng thẻ, từ mốc trở lên giữ bảng. Chỉ render một trong hai, không ẩn bằng CSS.
- Nút chính trên thẻ điện thoại cao 44px (`h-11`). Ô nhập điểm bật bàn phím số (`inputMode="decimal"`).
- Khi đang nhập cả danh sách (điểm danh, điểm số), Hủy / Lưu nằm ở `MobileActionBar` dính đáy màn hình.
- Ô thống kê: điện thoại xếp 3 cột (nhóm 3 ô) hoặc 2 cột (nhóm 4 ô), ẩn icon, nhãn ngắn.
- Trang nào có bảng rộng: cột nội dung phải co được (`SidebarInset` có `min-w-0`), bảng tự cuộn trong khung của nó.
