// THROWAWAY design preview (branch ui-ux-design-system).
// Shows the proposed warm amber theme with mock data so the look can be approved
// before it is rolled out to the real pages. Delete this page and its route afterwards.
import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Download,
  GraduationCap,
  Info,
  LayoutDashboard,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ---- Small building blocks proposed for the design system -------------------------

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const toneClass: Record<Tone, string> = {
  neutral: 'bg-muted text-muted-foreground',
  brand: 'bg-secondary text-secondary-foreground',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/15 text-warning-foreground',
  danger: 'bg-destructive/10 text-destructive',
  info: 'bg-[hsl(var(--info)/0.1)] text-[hsl(var(--info))]',
};

function Pill({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', toneClass[tone])}>
      {children}
    </span>
  );
}

function IconTile({ icon: Icon }: { icon: typeof Users }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
      <Icon className="h-5 w-5" />
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card variant="elevated" className="rounded-xl">
      <CardHeader className="p-6 pb-4 md:p-6 md:pb-4">
        <CardTitle className="font-heading text-base font-semibold">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-6 pt-0 md:p-6 md:pt-0">{children}</CardContent>
    </Card>
  );
}

function StatTile({ label, value, hint, icon }: { label: string; value: string; hint: string; icon: typeof Users }) {
  return (
    <Card variant="elevated" className="rounded-xl transition-shadow duration-200 hover:shadow-custom-lg">
      <CardContent className="flex items-start justify-between gap-4 p-5 md:p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 font-heading text-3xl font-semibold tabular-nums">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
        <IconTile icon={icon} />
      </CardContent>
    </Card>
  );
}

function SoftAlert({ tone, icon: Icon, title, children }: { tone: Tone; icon: typeof Info; title: string; children: React.ReactNode }) {
  return (
    <div className={cn('flex gap-3 rounded-lg px-4 py-3', toneClass[tone])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="text-sm">
        <p className="font-semibold">{title}</p>
        <p className="opacity-90">{children}</p>
      </div>
    </div>
  );
}

// ---- Mock data --------------------------------------------------------------------

const nav = [
  { group: 'Điều hành', items: [
    { icon: LayoutDashboard, label: 'Tổng quan', active: true },
    { icon: CalendarDays, label: 'Niên khóa' },
    { icon: GraduationCap, label: 'Chi đoàn' },
    { icon: CalendarDays, label: 'Lịch sinh hoạt' },
  ] },
  { group: 'Nhân sự', items: [
    { icon: Users, label: 'Đoàn viên' },
    { icon: UserCheck, label: 'Giáo lý viên' },
  ] },
  { group: 'Dạy giáo lý', items: [
    { icon: ClipboardCheck, label: 'Điểm danh' },
    { icon: Star, label: 'Điểm số' },
    { icon: BookOpen, label: 'Tài liệu' },
    { icon: BarChart3, label: 'Báo cáo' },
  ] },
  { group: 'Hệ thống', items: [{ icon: Settings, label: 'Cài đặt' }] },
];

const students = [
  { name: 'Nguyễn Minh Anh', saint: 'Maria', cls: 'Chiên Con 1', status: 'present' as const, score: 8.5 },
  { name: 'Trần Gia Bảo', saint: 'Giuse', cls: 'Chiên Con 1', status: 'late' as const, score: 7.2 },
  { name: 'Lê Thảo Chi', saint: 'Têrêsa', cls: 'Ấu Nhi 2', status: 'absent' as const, score: 5.8 },
  { name: 'Phạm Đức Duy', saint: 'Phêrô', cls: 'Ấu Nhi 2', status: 'excused' as const, score: 4.6 },
];

const statusPill = {
  present: <Pill tone="success"><Check className="h-3 w-3" />Có mặt</Pill>,
  late: <Pill tone="warning">Trễ</Pill>,
  absent: <Pill tone="danger">Vắng</Pill>,
  excused: <Pill tone="neutral">Có phép</Pill>,
};

const scoreTone = (score: number): Tone => (score >= 8 ? 'success' : score >= 6.5 ? 'brand' : score >= 5 ? 'warning' : 'danger');

const swatches = [
  { name: 'Chủ đạo (cam hổ phách)', varName: '--primary', use: 'Nút chính, mục đang chọn, liên kết' },
  { name: 'Cam nhạt', varName: '--secondary', use: 'Nền mục đang chọn, ô biểu tượng, nút phụ' },
  { name: 'Vàng nhấn', varName: '--gold', use: 'Điểm nhấn nhỏ (ngôi sao, huy hiệu)' },
  { name: 'Nền trang', varName: '--background', use: 'Nền kem rất nhạt' },
  { name: 'Chữ', varName: '--foreground', use: 'Màu than ấm thay cho navy' },
  { name: 'Chữ phụ', varName: '--muted-foreground', use: 'Mô tả, nhãn, chú thích' },
  { name: 'Thành công', varName: '--success', use: 'Có mặt, đạt, đã lưu' },
  { name: 'Cảnh báo', varName: '--warning', use: 'Trễ, cần chú ý' },
  { name: 'Lỗi', varName: '--destructive', use: 'Vắng, xóa, lỗi' },
  { name: 'Thông tin', varName: '--info', use: 'Gợi ý, thông báo trung tính' },
];

// ---- Page -------------------------------------------------------------------------

export default function DesignPreview() {
  const [useNewTheme, setUseNewTheme] = useState(true);
  const [loadingDemo, setLoadingDemo] = useState(false);

  return (
    <div className={cn('min-h-screen', useNewTheme ? 'theme-preview' : 'bg-background')}>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className={cn(
            'sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r lg:flex',
            useNewTheme ? 'border-border bg-card' : 'border-sidebar-border bg-sidebar text-sidebar-foreground',
          )}
        >
          <div className="flex h-16 items-center gap-3 px-5">
            <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', useNewTheme ? 'bg-primary text-primary-foreground' : 'gradient-gold text-gold-foreground')}>
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="font-heading text-sm font-semibold">Giáo Lý</p>
              <p className={cn('text-xs', useNewTheme ? 'text-muted-foreground' : 'text-sidebar-foreground/60')}>Xóm Chiếu</p>
            </div>
          </div>
          <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
            {nav.map(group => (
              <div key={group.group} className="space-y-0.5">
                <p className={cn('px-3 pb-1 text-[11px] font-medium', useNewTheme ? 'text-muted-foreground' : 'text-sidebar-foreground/50')}>{group.group}</p>
                {group.items.map(item => (
                  <a
                    key={item.label}
                    href="#"
                    onClick={event => event.preventDefault()}
                    className={cn(
                      'flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150',
                      useNewTheme
                        ? item.active
                          ? 'bg-secondary font-semibold text-secondary-foreground'
                          : 'text-foreground/75 hover:bg-muted hover:text-foreground'
                        : item.active
                          ? 'bg-sidebar-primary font-semibold text-sidebar-primary-foreground'
                          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60',
                    )}
                  >
                    <item.icon className={cn('h-4 w-4', useNewTheme && item.active && 'text-primary')} />
                    {item.label}
                  </a>
                ))}
              </div>
            ))}
          </nav>
          <div className={cn('flex items-center gap-3 border-t px-4 py-3', useNewTheme ? 'border-border' : 'border-sidebar-border')}>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">A</div>
            <div className="min-w-0 text-sm leading-tight">
              <p className="truncate font-medium">Admin</p>
              <p className={cn('text-xs', useNewTheme ? 'text-muted-foreground' : 'text-sidebar-foreground/60')}>Quản trị viên</p>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b bg-background/85 px-6 backdrop-blur-md lg:px-10">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <span>Hệ thống</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-foreground">Xem trước giao diện</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm">
                <span className="text-muted-foreground">Giao diện hiện tại</span>
                <Switch checked={useNewTheme} onCheckedChange={setUseNewTheme} aria-label="Đổi giữa giao diện mới và hiện tại" />
                <span className="font-medium">Giao diện mới</span>
              </div>
              <Button variant="ghost" size="icon" aria-label="Thông báo"><Bell className="h-4 w-4" /></Button>
            </div>
          </header>

          <main key={String(useNewTheme)} className="preview-enter mx-auto max-w-6xl space-y-6 px-6 py-8 lg:px-10">
            {/* Page header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-heading text-2xl font-semibold tracking-tight">Đoàn viên</h1>
                <p className="mt-1 text-sm text-muted-foreground">Ví dụ tiêu đề trang: một dòng tên trang và một dòng mô tả ngắn.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline"><Download className="h-4 w-4" />Xuất CSV</Button>
                <Button><Plus className="h-4 w-4" />Thêm đoàn viên</Button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatTile label="Tổng đoàn viên" value="150" hint="Niên khóa 2025 - 2026" icon={Users} />
              <StatTile label="Chi đoàn" value="6" hint="Đang hoạt động" icon={GraduationCap} />
              <StatTile label="Giáo lý viên" value="18" hint="Không tính quản trị viên" icon={UserCheck} />
              <StatTile label="Điểm danh gần nhất" value="86%" hint="Chúa Nhật, 13/12" icon={ClipboardCheck} />
            </div>

            {/* Table */}
            <Card variant="elevated" className="overflow-hidden rounded-xl">
              <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input className="rounded-lg pl-9" placeholder="Tìm theo tên, tên thánh..." />
                </div>
                <Tabs defaultValue="all">
                  <TabsList className="rounded-lg">
                    <TabsTrigger value="all" className="rounded-md">Tất cả</TabsTrigger>
                    <TabsTrigger value="cc" className="rounded-md">Chiên Con</TabsTrigger>
                    <TabsTrigger value="an" className="rounded-md">Ấu Nhi</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                      <th className="px-4 py-3 font-medium">Họ và tên</th>
                      <th className="px-4 py-3 font-medium">Chi đoàn</th>
                      <th className="px-4 py-3 font-medium">Điểm danh</th>
                      <th className="px-4 py-3 text-right font-medium">Điểm TB</th>
                      <th className="w-12 px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(student => (
                      <tr key={student.name} className="border-b transition-colors duration-150 last:border-0 hover:bg-muted/40">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                              {student.name.split(' ').pop()?.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium">{student.name}</p>
                              <p className="text-xs text-muted-foreground">{student.saint}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><Pill tone="brand">{student.cls}</Pill></td>
                        <td className="px-4 py-3">{statusPill[student.status]}</td>
                        <td className="px-4 py-3 text-right"><Pill tone={scoreTone(student.score)}>{student.score.toFixed(1)}</Pill></td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Thao tác"><MoreHorizontal className="h-4 w-4" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
                <span>Hiển thị 1-4 trên 150</span>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm">Trước</Button>
                  <Button variant="outline" size="sm">Sau</Button>
                </div>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Section title="Nút" description="Một nút chính mỗi khu vực; các nút còn lại dùng kiểu phụ hoặc viền.">
                <div className="flex flex-wrap gap-2">
                  <Button>Lưu thay đổi</Button>
                  <Button variant="secondary">Nút phụ</Button>
                  <Button variant="outline">Viền</Button>
                  <Button variant="ghost">Không nền</Button>
                  <Button variant="destructive"><Trash2 className="h-4 w-4" />Xóa</Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button disabled={loadingDemo} onClick={() => { setLoadingDemo(true); setTimeout(() => setLoadingDemo(false), 1500); }}>
                    {loadingDemo && <Loader2 className="h-4 w-4 animate-spin" />}
                    {loadingDemo ? 'Đang lưu...' : 'Bấm thử trạng thái đang lưu'}
                  </Button>
                  <Button variant="outline" size="icon" aria-label="Sửa"><Pencil className="h-4 w-4" /></Button>
                  <Button disabled>Không bấm được</Button>
                </div>
              </Section>

              <Section title="Nhãn trạng thái" description="Nền nhạt, chữ đậm cùng màu. Màu chỉ để báo trạng thái.">
                <div className="flex flex-wrap gap-2">
                  <Pill tone="success"><Check className="h-3 w-3" />Có mặt</Pill>
                  <Pill tone="warning">Trễ</Pill>
                  <Pill tone="danger">Vắng</Pill>
                  <Pill tone="neutral">Có phép</Pill>
                  <Pill tone="brand">Chiên Con</Pill>
                  <Pill tone="info">Mới</Pill>
                </div>
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-muted-foreground">Tỷ lệ điểm danh</p>
                  {[{ label: 'Chiên Con', value: 92 }, { label: 'Ấu Nhi', value: 68 }, { label: 'Thiếu Nhi', value: 41 }].map(row => (
                    <div key={row.label} className="grid grid-cols-[90px_1fr_40px] items-center gap-3 text-sm">
                      <span>{row.label}</span>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn('h-full rounded-full transition-[width] duration-500', row.value >= 80 ? 'bg-success' : row.value >= 50 ? 'bg-warning' : 'bg-destructive')}
                          style={{ width: `${row.value}%` }}
                        />
                      </div>
                      <span className="text-right font-medium tabular-nums">{row.value}%</span>
                    </div>
                  ))}
                </div>
              </Section>

              <Section title="Ô nhập" description="Cao 40px, viền mảnh, viền cam khi đang nhập.">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Họ và tên</Label>
                    <Input className="rounded-lg" placeholder="Nguyễn Văn A" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Ghi chú</Label>
                    <Textarea className="rounded-lg" placeholder="Ghi chú thêm..." />
                  </div>
                  <div className="flex flex-wrap items-center gap-6">
                    <label className="flex items-center gap-2 text-sm"><Checkbox defaultChecked />Gửi thông báo</label>
                    <label className="flex items-center gap-2 text-sm"><Switch defaultChecked />Đang hoạt động</label>
                  </div>
                </div>
              </Section>

              <Section title="Thông báo" description="Dùng cho lời nhắc trong trang.">
                <div className="space-y-2">
                  <SoftAlert tone="info" icon={Info} title="Gợi ý">Bạn có thể nhập danh sách bằng file CSV.</SoftAlert>
                  <SoftAlert tone="success" icon={CheckCircle2} title="Đã lưu">Điểm danh Chúa Nhật 13/12 đã được lưu.</SoftAlert>
                  <SoftAlert tone="warning" icon={AlertTriangle} title="Cần chú ý">2 chi đoàn chưa có giáo lý viên.</SoftAlert>
                  <SoftAlert tone="danger" icon={XCircle} title="Không lưu được">Kiểm tra kết nối rồi thử lại.</SoftAlert>
                </div>
              </Section>

              <Section title="Trạng thái trống" description="Khi chưa có dữ liệu: biểu tượng, một câu giải thích, một nút hành động.">
                <div className="flex flex-col items-center rounded-lg border border-dashed py-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-medium">Chưa có tài liệu nào</p>
                  <p className="mt-1 max-w-xs text-sm text-muted-foreground">Tải tài liệu lên để giáo lý viên trong chi đoàn cùng xem.</p>
                  <Button className="mt-4" size="sm"><Plus className="h-4 w-4" />Tải tài liệu</Button>
                </div>
              </Section>

              <Section title="Đang tải" description="Khung xám nhấp nháy nhẹ đúng chỗ nội dung sắp hiện, thay cho vòng quay.">
                <div className="space-y-3">
                  {[0, 1, 2].map(index => (
                    <div key={index} className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-full bg-foreground/[0.07]" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-1/2 bg-foreground/[0.07]" />
                        <Skeleton className="h-3 w-1/3 bg-foreground/[0.05]" />
                      </div>
                      <Skeleton className="h-5 w-14 rounded-full bg-foreground/[0.07]" />
                    </div>
                  ))}
                </div>
              </Section>
            </div>

            {/* Dialog mock */}
            <Section title="Hộp thoại" description="Bo góc lớn, tiêu đề rõ, nút chính nằm bên phải.">
              <div className="rounded-xl bg-foreground/5 p-6">
                <div className="mx-auto max-w-md rounded-xl border bg-card p-6 shadow-custom-lg">
                  <h3 className="font-heading text-lg font-semibold">Cho đoàn viên nghỉ?</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Trần Gia Bảo sẽ không còn trong danh sách chi đoàn. Dữ liệu điểm danh và điểm số vẫn được giữ, có thể khôi phục sau.
                  </p>
                  <div className="mt-6 flex justify-end gap-2">
                    <Button variant="outline">Hủy</Button>
                    <Button variant="destructive">Cho nghỉ</Button>
                  </div>
                </div>
              </div>
            </Section>

            {/* Palette + type */}
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <Section title="Bảng màu" description="Cam hổ phách là màu chủ đạo. Các màu khác chỉ dùng để báo trạng thái.">
                <div className="grid gap-3 sm:grid-cols-2">
                  {swatches.map(swatch => (
                    <div key={swatch.varName} className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 rounded-lg border" style={{ backgroundColor: `hsl(var(${swatch.varName}))` }} />
                      <div className="min-w-0 text-sm">
                        <p className="font-medium">{swatch.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{swatch.use}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>

              <Section title="Chữ" description="Be Vietnam Pro cho tiêu đề, Noto Sans cho nội dung.">
                <div className="space-y-3">
                  <p className="font-heading text-2xl font-semibold tracking-tight">Tiêu đề trang 24px</p>
                  <p className="font-heading text-base font-semibold">Tiêu đề khối 16px</p>
                  <p className="text-sm">Nội dung chính 14px, dễ đọc trong bảng và form.</p>
                  <p className="text-xs text-muted-foreground">Chú thích 12px, màu chữ phụ.</p>
                </div>
              </Section>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
