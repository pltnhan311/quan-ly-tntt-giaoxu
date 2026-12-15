# Design System (cam hổ phách) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Áp dụng giao diện cam hổ phách đã duyệt ở `/design-preview` cho toàn bộ app, thống nhất màu, component, bố cục và hiệu ứng.

**Architecture:** Đổi token CSS ở `:root` để mọi component shadcn tự nhận màu mới; chỉnh class gốc trong `src/components/ui/*`; thêm component dùng chung trong `src/components/common/`; làm lại khung bố cục (Sidebar, Header, AppShell, MainLayout); rồi sửa từng trang. Không đổi logic, dữ liệu, route.

**Tech Stack:** React 18 + TypeScript + Vite + Tailwind 3 + shadcn/ui (Radix) + lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-15-design-system-design.md`

## Global Constraints

- Giá trị token lấy đúng từ khối `.theme-preview` cuối `src/index.css` (bảng trong spec).
- Nút cao 40px (`h-10`), bo `rounded-lg`; mỗi khu vực một nút chính; không dùng `variant="gold"`/`"hero"` ở trang.
- Card `rounded-xl`, đệm 24px (thẻ số 20px); không dùng `variant="gold"` cho Card; không nền gradient.
- Màu trạng thái chỉ ở dạng nhạt (`/10`, `/15`) + chữ cùng màu; không màu Tailwind thô (`bg-pink-100`...).
- Hiệu ứng: vào trang 220ms một lần; hover 150ms; không `animationDelay`; tôn trọng `prefers-reduced-motion`.
- Chữ: tiêu đề trang 24px, tiêu đề khối 16px, nội dung 14px, chú thích 12px.
- Không đổi logic/dữ liệu/quyền/migration; không thêm thư viện; không làm chế độ tối.
- Kiểm tra mỗi task: `npx tsc -p tsconfig.app.json --noEmit` (0 lỗi), `npx eslint <file sửa>` (0 lỗi mới), `npm run build` thành công, chụp Edge ẩn 1440×900 (runner `%TEMP%\dp\run.mjs`, cần đăng nhập cho trang có bảo vệ).
- Commit local theo từng task trên nhánh `ui-ux-design-system`; chỉ push khi chủ dự án bảo.

## Review Focus

- Chữ trắng trên nền cam `--primary` (tương phản khoảng 3:1): chỉ dùng cho nút/khối chữ đậm ≥14px; liên kết và chữ cam trên nền trắng dùng `text-secondary-foreground` hoặc `text-primary` đậm. Soát ở Task 1 bằng ảnh chụp nút và liên kết.
- Popover/Dialog/Select render qua portal ra `body`: phải nhận màu mới vì token nằm ở `:root` (không phải class bọc). Soát ở Task 1 bằng mở một Select và một Dialog.
- Tên dài tiếng Việt (tên đoàn viên, tên chi đoàn, tên GLV) trong sidebar, header đường dẫn, bảng, thẻ: phải `truncate`, không đẩy vỡ hàng. Soát ở Task 3 và từng trang.
- Sidebar thu gọn (80px) và MobileMenu (màn 390px) vẫn dùng được sau khi đổi sang nền sáng. Soát ở Task 3 bằng ảnh chụp 1440 thu gọn và 390×844.
- Chỗ đang dùng `accent` với nghĩa "vàng đậm" (22 chỗ `bg/text/border-accent`, 23 chỗ `variant="gold"`) sẽ thành màu nhạt khi đổi nghĩa token: phải rà hết, không để chữ vàng nhạt trên nền trắng. Soát bằng grep ở Task 1 (danh sách) và đóng ở từng trang; Task cuối grep phải ra 0 chỗ `variant="gold"`.

---

### Task 1: Token và component gốc

**Files:**
- Modify: `src/index.css` (`:root` lấy giá trị `.theme-preview`; thêm `--info`; `--sidebar-*` sang sáng: background `0 0% 100%`, foreground `24 18% 16%`, primary `30 92% 47%`, accent `36 90% 95%`, accent-foreground `26 75% 32%`, border `36 26% 90%`; bóng mới; thêm `.page-enter` 220ms + reduced-motion; đổi `.animate-fade-in` thành 220ms, dịch 4px)
- Modify: `tailwind.config.ts` (màu `info: { DEFAULT: "hsl(var(--info))" }`; animation `fade-in` 0.22s, dịch 4px)
- Modify: `src/components/ui/button.tsx` (giữ variant `gold`/`hero` nhưng trỏ về kiểu `default` để trang cũ không vỡ; `lg`/`xl` vẫn tồn tại; bỏ `active:scale`), `card.tsx` (base `rounded-xl border bg-card shadow-custom-sm`; `elevated` = `shadow-custom-md`; `gold` = như `elevated`; `CardHeader` đệm `p-6`, `CardTitle` `text-base font-semibold font-heading`), `badge.tsx` (thêm tone `brand`, `info`, `neutral`; `gold` = `brand`; `default` = nền `secondary`), `input.tsx`/`select.tsx`/`textarea.tsx` (`rounded-lg`, nền `bg-card`), `tabs.tsx` (`rounded-lg`, trigger `rounded-md`), `dialog.tsx`/`alert-dialog.tsx`/`sheet.tsx` (overlay `bg-foreground/30 backdrop-blur-[2px]`, nội dung `rounded-xl bg-card`), `table.tsx` (head `h-10 bg-muted/50 text-xs`, cell `px-4 py-3`, row hover `bg-muted/40`), `skeleton.tsx` (`bg-foreground/[0.07]`)

- [ ] **Step 1:** Áp token và class như trên.
- [ ] **Step 2:** Lập danh sách các chỗ dùng accent cũ: `Get-ChildItem src -Recurse -Include *.tsx | Select-String 'variant="gold"|\b(bg|text|border)-accent'` → ghi vào ghi chú task để các task trang xử lý.
- [ ] **Step 3:** Kiểm tra (Global Constraints). Chụp `/design-preview` ở chế độ "Giao diện hiện tại": phải gần giống chế độ mới (vì token gốc đã đổi). Đăng nhập, mở một Select và một Dialog: nền trắng, focus cam.
- [ ] **Step 4:** Commit `feat(ui): warm amber tokens and base component styles`.

### Task 2: Component dùng chung

**Files:** Create trong `src/components/common/`:
- `PageHeader.tsx`: `PageHeader({ title: string; description?: string; actions?: ReactNode })` — h1 24px + mô tả 14px, actions bên phải, xếp dọc dưới 640px.
- `SectionCard.tsx`: `SectionCard({ title?: string; description?: string; actions?: ReactNode; children; className?; contentClassName? })` — Card elevated, header 16px.
- `IconTile.tsx`: `IconTile({ icon: LucideIcon; size?: 'sm' | 'md' })` — 32/40px, `rounded-lg bg-secondary text-primary`.
- `StatTile.tsx`: `StatTile({ label: string; value: ReactNode; hint?: string; icon: LucideIcon; tone?: 'default' | 'alert' })` — như trang mẫu; `alert` đổi ô biểu tượng sang `bg-destructive/10 text-destructive`.
- `Pill.tsx`: `Pill({ tone?: PillTone; children; className? })`, `type PillTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'`; export `pillToneClass: Record<PillTone, string>` ở `src/lib/tones.ts` (tách file để không vướng lint fast-refresh).
- `SoftAlert.tsx`: `SoftAlert({ tone: PillTone; title: string; children?; icon?: LucideIcon })`.
- `EmptyState.tsx`: `EmptyState({ icon: LucideIcon; title: string; description?: string; action?: ReactNode })`.
- `ListSkeleton.tsx`: `ListSkeleton({ rows?: number })` (mặc định 5) — hàng avatar + 2 dòng + nhãn.
- Modify: `src/lib/branches.ts` — `BRANCH_COLORS` sang tông nhạt dịu (nền `/10`–`/15` của các màu trong bảng; Chiên Con hồng nhạt `hsl(340 70% 96%)` chữ `hsl(340 55% 40%)` v.v., không dùng tên lớp Tailwind thô — dùng class arbitrary `bg-[hsl(...)]`).

- [ ] **Step 1:** Viết các component trên.
- [ ] **Step 2:** Thay phần tương ứng trong `src/pages/DesignPreview.tsx` bằng component dùng chung (trang mẫu thành nơi soát component).
- [ ] **Step 3:** Kiểm tra + chụp `/design-preview`: không khác ảnh đã duyệt.
- [ ] **Step 4:** Commit `feat(ui): shared page header, section, stat, pill, alert, empty and skeleton components`.

### Task 3: Bố cục

**Files:**
- Modify: `src/components/layout/Sidebar.tsx` — rộng 240px (`w-60`, thu gọn `w-20`), nền `bg-sidebar` (giờ là trắng) + `border-r`, bỏ `shadow-2xl`; logo ô `bg-primary text-primary-foreground` 36px; mục 36px chữ 14px; đang chọn `bg-sidebar-accent text-sidebar-accent-foreground font-semibold`, icon `text-primary`; hover `bg-muted`; nhãn nhóm 11px không viết hoa.
- Modify: `src/components/layout/MobileMenu.tsx` — cùng kiểu Sidebar.
- Modify: `src/components/layout/Header.tsx` — cao 64px; trái: nút menu (mobile) + đường dẫn `{group} › {title}` (tìm group từ `navigationGroups` theo `location.pathname`; trang không có trong menu như `/profile` chỉ hiện title); bỏ dòng chữ "Giáo lý Xóm Chiếu" và thanh trang trí.
- Modify: `src/components/layout/AppShell.tsx` — bỏ nền radial; `md:pl-60`/`md:pl-20`; vùng nội dung `max-w-6xl` (1152px) `px-6 py-8 lg:px-10`; bọc `<Outlet />` trong `<div key={location.pathname} className="page-enter">`.
- Modify: `src/components/layout/MainLayout.tsx` — `MainLayout({ title, subtitle?, actions?, children })` render `<PageHeader title description={subtitle} actions={actions} />` rồi `children` trong `space-y-6`; vẫn gọi `setMeta` để Header có title.

- [ ] **Step 1:** Làm như trên.
- [ ] **Step 2:** Kiểm tra + chụp `/dashboard` 1440×900 (mở và thu gọn sidebar) và 390×844 (mở MobileMenu). Tên dài phải cắt `…`.
- [ ] **Step 3:** Commit `feat(layout): light sidebar, breadcrumb header, in-content page header`.

### Task 4–12: Từng trang

Mỗi task: chuyển hành động đầu trang (nút Thêm/Import/Xuất…) vào prop `actions` của `MainLayout`; khối nội dung dùng `SectionCard`; thẻ số dùng `StatTile`; nhãn trạng thái dùng `Pill`/`Badge` tone mới; trống dùng `EmptyState`; đang tải dùng `ListSkeleton` hoặc `Skeleton` (vòng quay chỉ trong nút); bỏ `h-11`/`h-12` ép cỡ, `animate-fade-in`, `animationDelay`, `variant="gold"`, `gradient-*`, `shadow-gold`, màu Tailwind thô; đổi `text-accent`/`bg-accent` mang nghĩa vàng đậm sang `text-primary`/`bg-secondary`. Không đổi logic. Kiểm tra theo Global Constraints, chụp trang (đăng nhập admin), commit một commit mỗi task.

- [ ] **Task 4 — Tổng quan:** `src/pages/Dashboard.tsx`, `src/components/dashboard/*` (bỏ `DashboardHero` nền navy → `PageHeader` có lời chào + nút; `StatCard` → `StatTile`; `CardHeading` → `SectionCard`). Commit `style(dashboard): apply design system`.
- [ ] **Task 5 — Đoàn viên:** `src/pages/Students.tsx` (bảng theo kiểu mẫu, thanh tìm kiếm/lọc trong card, phân trang trên + dưới giữ nguyên chức năng). Commit `style(students): apply design system`.
- [ ] **Task 6 — Điểm danh:** `src/pages/Attendance.tsx`. Commit `style(attendance): apply design system`.
- [ ] **Task 7 — Điểm số:** `src/pages/Scores.tsx`, `src/components/scores/ScoreBadge.tsx` (dùng tone Pill: Giỏi success, Khá brand, TB warning, Yếu danger). Commit `style(scores): apply design system`.
- [ ] **Task 8 — Chi đoàn + Chi tiết:** `src/pages/Classes.tsx`, `src/pages/ClassDetail.tsx`. Commit `style(classes): apply design system`.
- [ ] **Task 9 — Giáo lý viên + Người dùng:** `src/pages/Catechists.tsx`, `src/pages/Users.tsx`. Commit `style(people): apply design system`.
- [ ] **Task 10 — Niên khóa + Lịch + Cài đặt:** `src/pages/AcademicYears.tsx`, `src/pages/Schedule.tsx`, `src/pages/Settings.tsx`. Commit `style(admin-pages): apply design system`.
- [ ] **Task 11 — Tài liệu + Báo cáo:** `src/pages/Materials.tsx`, `src/pages/Reports.tsx`. Commit `style(materials-reports): apply design system`.
- [ ] **Task 12 — Hồ sơ, Đăng nhập, Cài ứng dụng, 404:** `src/pages/Profile.tsx`, `Auth.tsx` (giữ ảnh nhà thờ bên trái; form bên phải theo kiểu mới), `Install.tsx`, `NotFound.tsx`. Commit `style(misc-pages): apply design system`.

### Task 13: Dọn dẹp và ghi quy tắc

**Files:**
- Delete: `src/pages/DesignPreview.tsx`; bỏ route và lazy import trong `src/App.tsx`; bỏ khối `.theme-preview`/`.preview-enter` trong `src/index.css`.
- Delete nếu không còn dùng: `src/components/dashboard/StatCard.tsx`, `CardHeading.tsx`, `DashboardHero.tsx`; biến thể `gold`/`hero` của Button và `gold` của Card nếu grep ra 0 chỗ dùng.
- Create: `.kiro/steering/design-system.md` — quy tắc ngắn gọn (màu và khi dùng, component dùng chung và khi dùng, cỡ chữ, nút, card, hiệu ứng, những điều cấm).
- Modify: `.kiro/steering/project-context.md` — mục tiến độ: giao diện đã chuẩn hóa, trỏ tới `design-system.md`.

- [ ] **Step 1:** Grep phải ra 0: `variant="gold"`, `variant="hero"`, `animationDelay`, `gradient-hero`, `shadow-gold`, `bg-(red|green|blue|yellow|pink|gray)-\d00`.
- [ ] **Step 2:** Xóa/ghi như trên; kiểm tra Global Constraints; chụp lại Tổng quan, Đoàn viên, Điểm danh.
- [ ] **Step 3:** Commit `chore(ui): remove design preview, document design system`.
