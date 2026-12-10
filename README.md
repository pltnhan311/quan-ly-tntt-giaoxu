# Quản lý TNTT - Giáo xứ Xóm Chiếu

Ứng dụng web quản lý Đoàn Thiếu Nhi Thánh Thể của Giáo xứ Xóm Chiếu: niên khóa, ngành, chi đoàn, giáo lý viên, đoàn viên, điểm danh, điểm số, lịch sinh hoạt và tài liệu giáo án.

Ứng dụng chỉ dành cho nhân sự (admin, trưởng ngành, giáo lý viên). Đoàn viên không đăng nhập.

## Công nghệ

- Vite, React, TypeScript
- Tailwind CSS, shadcn/ui
- React Query, React Router
- Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- PWA (cài lên điện thoại được)

## Chạy trên máy

Cần Node.js 18 trở lên.

```sh
npm ci
npm run dev
```

Mở http://localhost:8080.

Các lệnh khác:

| Lệnh | Việc làm |
|---|---|
| `npm run build` | Build bản chạy thật vào `dist/` |
| `npm run preview` | Chạy thử bản đã build |
| `npm run lint` | Kiểm tra mã bằng ESLint |

### Biến môi trường

File `.env` cần ba biến (giá trị lấy trong Supabase Dashboard > Project Settings > API):

```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_SUPABASE_PROJECT_ID
```

`VITE_SUPABASE_PUBLISHABLE_KEY` là khóa công khai (anon key), được phép nằm trong mã gửi cho trình duyệt. Tuyệt đối không đưa `service_role` key vào repo hay vào biến `VITE_*`.

## Vai trò và quyền

| Vai trò | Quyền chính |
|---|---|
| `admin` | Toàn quyền: niên khóa, ngành, lớp, giáo lý viên, người dùng, lịch, mọi dữ liệu |
| `truong_nganh` | Xem toàn bộ lớp trong ngành mình phụ trách. Chỉ sửa dữ liệu lớp mình dạy |
| `glv` | Xem và sửa dữ liệu lớp mình được phân công |

Quyền được kiểm tra ở database bằng Row Level Security, không chỉ ẩn nút trên giao diện. Giao diện chỉ là lớp hiển thị.

- Lịch sinh hoạt, ngoại lệ lịch, sự kiện giáo xứ: mọi nhân sự xem, chỉ admin sửa.
- Tài liệu: mọi nhân sự đều upload được. Admin xóa tất cả, người khác chỉ xóa file của mình. Ai xem được tài liệu nào phụ thuộc phạm vi (chung, ngành, lớp).
- Xóa giáo lý viên là xóa mềm: hồ sơ bị ẩn và tài khoản bị khóa đăng nhập, dữ liệu vẫn được giữ.

## Cơ sở dữ liệu (Supabase)

Cấu trúc nằm trong `supabase/migrations/`. Các file đặt tên theo thời gian và phải chạy theo thứ tự. Cách chạy một migration: mở Supabase Dashboard > SQL Editor, dán nội dung file rồi Run (hoặc dùng Supabase CLI: `supabase db push`).

Khi thêm migration mới, nhớ cập nhật `src/integrations/supabase/types.ts` cho khớp (file này mô tả bảng, cột và hàm để TypeScript kiểm tra).

### Edge Functions

Nằm trong `supabase/functions/`. Phải deploy lên Supabase thì mới dùng được:

| Function | Việc làm | Ai gọi được |
|---|---|---|
| `create-glv-account` | Tạo tài khoản giáo lý viên | Chỉ admin |
| `deactivate-user` | Xóa mềm hoặc khôi phục tài khoản (khóa đăng nhập) | Chỉ admin |

Cả hai dùng service role key do Supabase cấp sẵn cho function, không cần cấu hình thêm.

### Storage

Tài liệu giáo án lưu trong bucket `learning_materials` (công khai, tối đa 10 MB, chỉ PDF và Word). Bucket và policy được tạo bởi migration `20260901000006_...`.

### Cài đặt Auth cần bật

- **Tắt đăng ký công khai** (Authentication > Sign In / Providers > "Allow new users to sign up" = tắt). Tài khoản chỉ được tạo qua admin.

## Cấu trúc thư mục

```
src/
  pages/        Mỗi trang là một file (tải theo nhu cầu)
  components/   Thành phần giao diện (ui/ là shadcn)
  hooks/        Truy vấn Supabase bằng React Query
  contexts/     AuthContext (đăng nhập, vai trò)
  lib/          Hàm dùng chung (vd. fetchAll để đọc quá 1000 dòng)
  integrations/supabase/   Client và kiểu dữ liệu
supabase/
  migrations/   Cấu trúc database và policy
  functions/    Edge Functions
```

Supabase mặc định chỉ trả tối đa 1000 dòng mỗi lần. Với bảng có thể lớn hơn (điểm danh, điểm số, học sinh), dùng `fetchAllRows` trong `src/lib/fetchAll.ts` để đọc hết các trang.

## Triển khai

Dự án được kết nối với [Lovable](https://lovable.dev/projects/93e6c601-7e9d-4aca-848f-0a064c4a627d). Thay đổi đẩy lên nhánh `main` sẽ được Lovable cập nhật. Bản build tĩnh (`dist/`) cũng có thể đặt lên bất kỳ dịch vụ lưu trữ web tĩnh nào, miễn là cấu hình chuyển mọi đường dẫn về `index.html`.
