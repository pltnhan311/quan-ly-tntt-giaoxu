# Bối cảnh dự án: Quản lý TNTT Giáo xứ Xóm Chiếu

File này để một phiên làm việc mới (máy khác, hội thoại mới) nắm được dự án đã đi tới đâu,
những gì đã chốt và người dùng thích làm việc thế nào. Đọc file này, `README.md` và
`git log --oneline -40` trước khi bắt đầu. Cập nhật file này khi có quyết định mới.

Không ghi khóa bí mật vào đây. Dự án chỉ giữ anon key công khai trong `.env`.

## Dự án là gì
Ứng dụng web cho Đoàn Thiếu Nhi Thánh Thể, Giáo xứ Xóm Chiếu (Quận 4, TP.HCM): niên khóa, ngành,
chi đoàn, giáo lý viên (GLV), đoàn viên, điểm danh, điểm số, lịch sinh hoạt, tài liệu.
Chỉ nhân sự dùng (admin, trưởng ngành, GLV). **Đoàn viên (học sinh) không đăng nhập.**
Quy mô: khoảng 700 đoàn viên, mỗi chi đoàn khoảng 25 em.

- Giao diện và thông báo: **tiếng Việt, UTF-8**.
- Công nghệ: Vite, React, TypeScript, Tailwind, shadcn/ui, React Query, React Router, PWA; backend Supabase
  (Postgres + RLS, Auth, Storage, Edge Functions). Dự án khởi đầu từ Lovable.
- Chạy: `npm ci`, `npm run dev` (cổng 8080). Build: `npm run build`. Kiểm tra: `npx tsc -p tsconfig.app.json --noEmit`, `npx eslint <file>`.
- `.env` (đã nằm trong repo) chỉ có URL và anon key của Supabase. Project id nằm ở `supabase/config.toml`.

## Quy tắc quyền (do database chốt bằng RLS, giao diện chỉ phản chiếu)
- **admin:** toàn quyền.
- **glv:** đọc/sửa dữ liệu của lớp mình được phân công (`class_catechists`).
- **truong_nganh:** xem mọi lớp trong ngành mình phụ trách, nhưng chỉ **sửa** lớp mình trực tiếp dạy.
- Hàm nền: `has_role`, `is_staff`, `can_teach_class`, `can_teach_student`, `can_view_material`, `is_account_active`.
  Hồ sơ giáo lý viên có `is_active = false` thì mất mọi quyền theo role (xóa mềm).
- Lịch sinh hoạt (sự kiện giáo xứ): mọi nhân sự xem, **chỉ admin sửa**.
- Tài liệu: mọi nhân sự upload được (lớp, ngành hoặc chung). Admin xóa tất cả, người khác chỉ xóa file của mình.
  Xem: chung thì mọi nhân sự; ngành thì admin, trưởng ngành đó, GLV có lớp thuộc ngành; lớp thì admin và người dạy lớp; người upload luôn thấy file của mình.
  Bucket `learning_materials` công khai (10 MB, PDF/Word). Tên file gốc lưu ở cột `file_name`.
- Đăng ký công khai của Supabase **đã tắt**. Tài khoản chỉ tạo qua edge function `create-glv-account` (chỉ admin gọi được).
  Trigger tự gán admin cho user mới **đã bị xóa**. Muốn thêm admin phải thêm dòng vào `user_roles` bằng tay.
- Xóa người dùng/GLV là **xóa mềm** qua edge function `deactivate-user` (khóa đăng nhập + `is_active=false`, có thể khôi phục).
- Đoàn viên "Cho nghỉ" cũng là xóa mềm (`students.is_active=false`), có công tắc xem riêng và nút Khôi phục.
- Xóa chi đoàn: chỉ admin, chỉ khi **không còn đoàn viên (kể cả đã nghỉ), điểm danh, điểm số, tài liệu** (hàm `delete_empty_class`).
  Các khóa ngoại của điểm danh, điểm số, tài liệu, `students.class_id` và `student_enrollments.academic_year_id` là `RESTRICT`
  để xóa lớp hay niên khóa không thể lỡ tay xóa dây chuyền dữ liệu.

## Các quyết định thiết kế đã chốt
- **Điểm danh:** một bảng cho mỗi Chủ nhật, gồm Giáo lý (Có mặt/Vắng/Có phép) và Thánh lễ (tích) độc lập nhau, lưu **cùng một lần**
  bằng hàm `save_sunday_attendance` (nguyên khối). Chỉ chọn được các Chủ nhật. Dữ liệu duy nhất theo (đoàn viên, ngày).
  "Trễ" chỉ còn trong dữ liệu cũ. Không phân biệt "vắng" và "chưa điểm danh" trong file CSV xuất (đã quyết định bỏ qua).
  Lớp không phải của mình thì chỉ hiện "Chỉ xem".
- **Đoàn viên:** thứ tự cột Tên Thánh rồi Họ và tên. Chế độ "Tất cả chi đoàn" cho admin/trưởng ngành; phân trang **30 em/trang**,
  nút chuyển trang ở đầu danh sách và thanh ghim ở đáy; tìm không dấu. Nhập CSV: xem trước từng dòng (Hợp lệ/Trùng/Lỗi), chỉ nhập dòng hợp lệ trong một lần ghi,
  trùng theo (họ tên + ngày sinh) trong lớp hoặc trong file, tối đa 500 dòng/lần, gán tất cả vào lớp đang chọn.
  Cột SĐT học viên/phụ huynh tùy chọn, tìm theo tên tiêu đề.
- **Điểm số:** mọi lớp có 2 học kỳ. Mỗi kỳ có **1 đến 5 bài kiểm tra** (số bài do từng lớp và từng kỳ đặt, mặc định 1, bảng `class_term_settings`) và đúng **1 điểm cuối kỳ**.
  Một điểm được xác định bởi (đoàn viên, lớp, học kỳ, loại `test`/`final`, thứ tự). ĐTB kỳ = (trung bình các bài kiểm tra + cuối kỳ) / 2, nên cuối kỳ luôn 50%;
  chỉ hiện khi có điểm cuối kỳ và ít nhất một bài kiểm tra. ĐTB cả năm = trung bình hai kỳ, chỉ hiện khi đủ cả hai. Công thức nằm ở `src/lib/scoring.ts`, dùng chung cho Điểm số và Báo cáo.
  Trang Điểm số có tab Học kỳ 1, Học kỳ 2, Cả năm; nhập cả tab một lần rồi lưu nguyên khối (`save_class_scores`), khi đang nhập thì khóa tab và ô chọn lớp.
  Admin và GLV dạy lớp đó thêm/bớt cột bài kiểm tra (`set_class_test_count`); cột đã có điểm thì không bớt được. Chưa có xếp loại, xuất Excel, in phiếu điểm (chưa cần).
  Điểm cũ đã chuyển: Thuyết trình thành Kiểm tra 1, Thi thành Cuối kỳ; cột `type` cũ vẫn giữ để lùi được.
- **Báo cáo:** mở cho admin (mọi lớp), trưởng ngành (các lớp trong ngành mình) và GLV (lớp mình dạy); phạm vi do database quyết định. Chuyên cần = số buổi có mặt / tổng buổi đã điểm danh, nên "Có phép" vẫn bị tính vào tổng (đã chốt). Xếp loại theo ĐTB cả năm: Giỏi từ 8, Khá từ 6,5, Trung bình từ 5, Yếu dưới 5. Em chưa có dữ liệu không tính vào trung bình lớp. Chưa có xuất Excel (đã bỏ nút giả), chưa có báo cáo cấp ngành hay danh sách em vắng nhiều.
- **Dữ liệu lớn:** Supabase cắt ở 1000 dòng; dùng `fetchAllRows` (`src/lib/fetchAll.ts`) cho các bảng có thể lớn hơn.
- **Giao diện:** `AppShell` giữ menu và header, trang tải lười (`React.lazy`). Thẻ số liệu theo kiểu ô biểu tượng nền nhạt + nhãn + con số trung tính.
- **Chi đoàn:** bộ lọc niên khóa mặc định là niên khóa đang hoạt động, có dòng báo khi còn chi đoàn ở niên khóa khác.
- Migration nằm ở `supabase/migrations/` theo thứ tự thời gian; **chạy tay** trong Supabase SQL Editor (không dùng CLI). Edge function **deploy tay** trên Dashboard. Đã chạy trên Supabase đến hết `20260901000017_academic_year_terms.sql`.
  Khi đổi cấu trúc DB nhớ cập nhật `src/integrations/supabase/types.ts`.

## Cách người dùng thích làm việc
- Trả lời **tiếng Việt**, ngắn gọn, nói rõ cái gì đã làm và cái gì chưa.
- Việc có quyết định thiết kế: **bàn trước** (nêu hiện trạng, đề xuất, câu hỏi cần chốt), được đồng ý rồi mới sửa. Hay trả lời tắt ("đề xuất của b", "ok làm đi").
- Đi **từng chức năng một**, từng câu một. Không làm phần chưa được phép.
- **Không commit/push khi chưa được bảo.** "commit" = commit cục bộ. "push" hoặc "commit push" = commit rồi đẩy lên `origin main`. Tách commit theo chủ đề.
- **Hỏi trước khi cài phần mềm**. Máy công ty không có quyền admin.
- Người dùng tự test trên giao diện rồi báo lại; sau khi tôi sửa phải nói rõ cách thử.
- Khi cần chạy SQL: sao chép vào clipboard và mở SQL Editor để người dùng chỉ dán rồi Run (xem lưu ý mã hóa bên dưới).

## Lưu ý kỹ thuật khi làm việc (máy Windows, PowerShell 5.1)
- Git: máy chưa có `user.name`/`user.email` toàn cục. Truyền theo từng lệnh:
  `git -c user.name=pltnhan311 -c user.email=pltnhan311@users.noreply.github.com commit ...`. Không đổi cấu hình toàn cục.
  Push lần đầu mở trình duyệt đăng nhập GitHub. Xác nhận bằng `git ls-remote origin main` so với `git rev-parse HEAD` (PowerShell báo lỗi giả vì git ghi tiến độ ra stderr).
  Stage theo tên file. `git add` một đường dẫn đã bị xóa làm hỏng cả lệnh.
- **Mã hóa:** khi sao chép SQL có tiếng Việt vào clipboard phải đọc file bằng UTF-8:
  `Set-Clipboard -Value ([IO.File]::ReadAllText($path,(New-Object Text.UTF8Encoding($false))))`. `Get-Content -Raw` làm hỏng dấu và chữ hỏng đi vào database.
- Không đặt dấu nháy cong (‘ ’) trong chuỗi PowerShell, nó bị coi là dấu nháy. Dấu backtick trong chuỗi PowerShell dễ làm hỏng mẫu JSX/template literal.
  Với `[regex]::Replace` và `MatchEvaluator`, chuỗi thay thế **không** mở rộng `$1`.
- Chữ tiếng Việt hiện lệch trong màn hình lệnh là bình thường, file vẫn đúng. Kiểm tra bằng `.Contains('chuỗi tiếng Việt')` sau khi đọc UTF-8.
- Máy chủ dev: tiến trình nền của công cụ có thể bị tắt giữa chừng. Chạy tách riêng:
  `Start-Process cmd.exe -ArgumentList '/c','npm run dev > "%TEMP%\tntt-dev.log" 2>&1' -WindowStyle Hidden`, rồi kiểm tra cổng 8080 và `http://localhost:8080/`.
- Sau mỗi thay đổi: `tsc` (0 lỗi), `eslint` file đã sửa, `npm run build`. Logic thuần (đọc CSV, tìm kiếm) kiểm tra bằng một script Node nhỏ dùng `esbuild`.
- Dữ liệu thử (CSV các ngành Chiên Con, Thiếu, Nghĩa, Hiệp Sĩ, Dự Trưởng, 25 em mỗi lớp, tên giả) nằm ngoài repo; tạo lại được bằng script ghép tên ngẫu nhiên có seed.

## Tiến độ
**Đã xong:** sửa các lỗi bảo mật và phân quyền; điểm danh gộp một bảng; điểm số theo học kỳ và số bài kiểm tra linh hoạt; báo cáo; Đoàn viên (cho nghỉ/khôi phục, nhập CSV, tìm mọi lớp, phân trang, SĐT phụ huynh);
hồ sơ cá nhân (`/profile`); tài liệu (danh sách, giữ tên file); xóa chi đoàn trống; bảo vệ dữ liệu lịch sử; khung giao diện không chớp; tải trang theo nhu cầu.

**Giáo lý viên (đã rà soát):** danh sách ai cũng xem được; vai trò admin/Trưởng Ngành lấy qua RPC `get_staff_roles()` (migration 012); admin không tính vào thẻ thống kê, Trưởng Ngành tính là GLV; Cho nghỉ có hộp xác nhận, admin xem được GLV đã nghỉ và Khôi phục; GLV đã nghỉ bị ẩn khỏi 'phụ trách' của chi đoàn; tìm kiếm không phân biệt dấu (`src/lib/search.ts`). Email là tên đăng nhập nên khóa, không sửa được sau khi tạo (nhập sai thì cho nghỉ và tạo lại; nếu sau này cần thì làm edge function đổi email Auth).

**Người dùng (đã rà soát):** chỉ để đổi vai trò Admin/GLV (admin only); không có nút xóa (cho nghỉ/khôi phục ở trang Giáo lý viên); chỉ hiện tài khoản đang hoạt động; không tự đổi vai trò của mình; đổi vai trò có hộp xác nhận; có tìm kiếm không dấu. Hook không còn tự tạo hồ sơ 'Unknown User' hay bật lại tài khoản. Chưa có chặn ở DB cho việc tự hạ quyền (chỉ chặn ở UI).

**Lịch sinh hoạt (đã rà soát):** chỉ còn sự kiện chung của xứ đoàn (`parish_events`, admin quản lý, staff xem), xem theo Tuần/Tháng. Đã bỏ lịch định kỳ chi đoàn và nghỉ/dời lịch (migration 013 xóa bảng `class_schedules`, `schedule_exceptions`). Tổng quan hiện 'sự kiện sắp tới'. Giờ sinh hoạt chung nay cấu hình ở trang Cài đặt.

**Niên khóa (đã sửa phần cơ bản):** có Sửa (tên/ngày), kiểm tra ngày kết thúc sau ngày bắt đầu và không trùng tên, kích hoạt niên khóa có hộp xác nhận và chạy qua RPC `set_active_academic_year` (atomic, admin), số chi đoàn/đoàn viên lấy từ RPC `get_academic_year_counts` (migration 014), bỏ hiệu ứng. **Tạm bỏ qua (user quyết):** chức năng chuyển lên lớp đầu năm (hiện: hiện sang niên khóa mới phải tạo lại chi đoàn và nhập đoàn viên bằng CSV).

**Tổng quan (đã làm lại theo vai trò):** `src/pages/Dashboard.tsx` chỉ chọn bố cục; dữ liệu ở `useDashboardData`; giao diện ở `src/components/dashboard/` (DashboardHero, AdminDashboard, BranchDashboard, TeacherDashboard, StatCard, CardHeading, RateBar, UpcomingEventsCard). Theo design system sẵn có (gradient-hero, StatCard, Card gold/elevated/interactive, badge có sẵn, animate-fade-in lần lượt); user không thích nhiều màu (spam màu) cũng như quá xám. Admin: 4 số (đoàn viên, chi đoàn, GLV không tính admin, chi đoàn cần chú ý), điểm danh gần nhất toàn xứ + theo ngành, cần chú ý, sự kiện. Trưởng Ngành: 3 số, chi đoàn trong ngành kèm tỷ lệ điểm danh, sự kiện. GLV: thẻ từng chi đoàn kèm tỷ lệ và nút Điểm danh/Nhập điểm, sự kiện. Tỷ lệ điểm danh = (có mặt + trễ)/đã ghi nhận, buổi gần nhất có dữ liệu, RPC `get_latest_attendance_summary` (migration 015). Mốc màu tỷ lệ dùng chung `src/lib/rate.ts` (cả Báo cáo): ≥80 xanh, ≥50 vàng cam, <50 đỏ. Số đoàn viên từ `classes.students(count)` chỉ tính `is_active`. Thứ tự và màu ngành dùng chung `src/lib/branches.ts`.

**Cài đặt (đã rà soát):** chỉ còn 'Giờ sinh hoạt' chung cho toàn xứ đoàn (bảng 1 dòng `parish_settings`, migration 016; staff đọc, admin sửa; hook `useParishSettings`/`useSessionTimeLabel`). Điểm danh và Chi tiết chi đoàn hiện giờ này; cột `classes.schedule` không còn dùng. Đã bỏ dialog import khởi tạo niên khóa (thiếu ngành, dò tên lớp gần đúng, bỏ qua kiểm tra niên khóa) và dòng 'Supabase Auth'. `/install`: bỏ dòng 'thông báo (sắp có)', trang đăng nhập có link 'Cài đặt ứng dụng lên điện thoại'. Menu Giáo lý viên mở cho mọi staff (GLV chỉ xem).

**Học kỳ:** ngày bắt đầu/kết thúc HK1 và HK2 đặt riêng cho từng niên khóa (4 cột `term1_start/term1_end/term2_start/term2_end` trên `academic_years`, migration 017) trong hộp thoại Niên khóa; mặc định HK1 = đầu niên khóa → 31/12, HK2 = 1/1 → cuối niên khóa. Logic ở `src/lib/terms.ts`; dùng cho tab mặc định ở Điểm số và bộ lọc học kỳ ở Báo cáo. Ngày ngoài hai học kỳ chỉ tính vào Cả năm.

**Chưa rà soát:** đã rà soát hết các module chính.

**Giao diện (nhánh `ui-ux-design-system`):** đã chuẩn hóa toàn app theo giao diện cam hổ phách chủ dự án duyệt (sidebar sáng, tiêu đề trang trong nội dung, component dùng chung ở `src/components/common/`). Quy tắc: `.kiro/steering/design-system.md`. Nhánh `ui-contrast-a` (tách từ `ui-ux-design-system`): sửa tương phản toàn app theo WCAG AA (cam đậm #B84F08, navy #2B3990 cho link/focus, chữ phụ #5B5650), logo xứ đoàn ở sidebar, trang đăng nhập và icon PWA. Ưu tiên máy tính; tối ưu điện thoại để đợt sau. Có tài khoản admin thử nghiệm để tự chụp màn hình kiểm tra (chủ dự án cấp, không ghi mật khẩu vào repo).

**Có thể xem xét làm (chưa ưu tiên, user thấy hiện tại tạm ổn):**
- Chuyển lên lớp đầu năm: chuyển đoàn viên từ chi đoàn niên khóa cũ sang chi đoàn niên khóa mới (hiện phải tạo lại chi đoàn và nhập đoàn viên bằng CSV).
- Nhập đoàn viên CSV nhiều chi đoàn trong một file (thêm cột Lớp); hiện mỗi lần một chi đoàn, giới hạn 500 dòng.
- Xuất Excel ở trang Báo cáo.
- Thông báo lỗi chi tiết từng dòng khi import GLV.
- Đổi email đăng nhập của GLV bằng edge function (hiện email bị khóa, nhập sai thì cho nghỉ và tạo lại).
- Chặn ở DB việc admin tự hạ quyền của mình (hiện chỉ chặn ở UI).
- Lịch sử xếp lớp của em đã nghỉ vẫn ghi "Hiện tại" (chỉ cập nhật khi đổi lớp).
- Trang Chi đoàn còn hiệu ứng hiện dần từng thẻ (`animationDelay`).
**Người dùng đã chọn bỏ qua:** `npm audit` (35 cảnh báo, rủi ro thực tế thấp), bật `strict` của TypeScript (còn khoảng 57 lỗi), lỗi ESLint cũ,
mật khẩu mặc định `123456` của GLV (chưa đổi), phân biệt "vắng" với "chưa điểm danh" trong CSV, đổi mật khẩu và ảnh đại diện trong hồ sơ.
