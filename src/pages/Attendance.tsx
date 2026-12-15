import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useClasses } from '@/hooks/useClasses';
import { useStudents } from '@/hooks/useStudents';
import { useMyProfile } from '@/hooks/useMyProfile';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle2, XCircle, AlertCircle, Save, Users, Loader2, Database, Download, Pencil, Calendar, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { ExportAttendanceDialog } from '@/components/attendance/ExportAttendanceDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionTimeLabel } from '@/hooks/useParishSettings';
import { cn } from '@/lib/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

// One row of the Sunday sheet: catechism attendance and Mass attendance for one student.
interface SundayRecord {
  studentId: string;
  status: AttendanceStatus;
  note: string;
  massAttended: boolean;
}

function getClosestSunday(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  if (day !== 0) {
    result.setDate(result.getDate() - day);
  }
  return result;
}

function getSundaysInMonth(year: number, month: number): Date[] {
  const sundays: Date[] = [];
  const date = new Date(year, month, 1);
  while (date.getDay() !== 0) {
    date.setDate(date.getDate() + 1);
  }
  while (date.getMonth() === month) {
    sundays.push(new Date(date));
    date.setDate(date.getDate() + 7);
  }
  return sundays;
}

function formatDateToYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// A count with its label, in the same style as the stat cards on the other pages: a tinted icon tile
// carries the status colour, the number itself stays neutral (and fades when it is zero).
const STAT_TONES = {
  success: { tile: 'bg-success/10', icon: 'text-success' },
  destructive: { tile: 'bg-destructive/10', icon: 'text-destructive' },
  muted: { tile: 'bg-muted', icon: 'text-muted-foreground' },
} as const;

function StatItem({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: LucideIcon;
  value: number;
  label: string;
  tone: keyof typeof STAT_TONES;
}) {
  const colors = STAT_TONES[tone];
  return (
    <div className="flex items-center gap-3 rounded-xl bg-muted/40 p-3">
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', colors.tile)}>
        <Icon className={cn('h-5 w-5', colors.icon)} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs leading-tight text-muted-foreground">{label}</p>
        <p className={cn('text-2xl font-bold leading-tight', value === 0 ? 'text-muted-foreground' : 'text-foreground')}>
          {value}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  switch (status) {
    case 'present':
      return <Badge variant="present">Có mặt</Badge>;
    case 'absent':
      return <Badge variant="absent">Vắng</Badge>;
    case 'late':
      return <Badge variant="late">Trễ</Badge>;
    case 'excused':
      return <Badge variant="excused">Có phép</Badge>;
  }
}

export default function Attendance() {
  const { user, userRole } = useAuth();
  const sessionTime = useSessionTimeLabel();
  const queryClient = useQueryClient();
  const { data: myProfile } = useMyProfile(user?.id);
  const { data: classes, isLoading: classesLoading } = useClasses();
  const [selectedClass, setSelectedClass] = useState<string>('');

  const defaultSunday = getClosestSunday(new Date());
  const currentYear = defaultSunday.getFullYear();
  const [selectedMonth, setSelectedMonth] = useState<number>(defaultSunday.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(defaultSunday.getFullYear());
  const [selectedDate, setSelectedDate] = useState<string>(formatDateToYYYYMMDD(defaultSunday));

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showEditConfirm, setShowEditConfirm] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [records, setRecords] = useState<SundayRecord[]>([]);

  const { data: students, isLoading: studentsLoading } = useStudents(selectedClass || undefined, 'active', !!selectedClass);
  const classStudents = students || [];
  const selectedClassInfo = classes?.find(c => c.id === selectedClass);

  // Admins record every class. Everyone else records only the classes they teach.
  // (A branch leader can view the other classes of the branch, but the database refuses their edits.)
  const canManageSelectedClass =
    userRole === 'admin' || !!myProfile?.classes.some(c => c.id === selectedClass);

  // Edits belong to one class and one date. Leave edit mode when either changes,
  // otherwise the edited rows would be saved onto the newly selected date.
  const resetEditing = () => setIsEditing(false);

  const years = [currentYear - 1, currentYear, currentYear + 1];
  const months = Array.from({ length: 12 }, (_, value) => ({ value, label: `Tháng ${value + 1}` }));
  const sundays = getSundaysInMonth(selectedYear, selectedMonth);

  const handleMonthChange = (monthVal: string) => {
    const month = parseInt(monthVal);
    resetEditing();
    setSelectedMonth(month);
    const newSundays = getSundaysInMonth(selectedYear, month);
    if (newSundays.length > 0) {
      setSelectedDate(formatDateToYYYYMMDD(newSundays[0]));
    }
  };

  const handleYearChange = (yearVal: string) => {
    const year = parseInt(yearVal);
    resetEditing();
    setSelectedYear(year);
    const newSundays = getSundaysInMonth(year, selectedMonth);
    if (newSundays.length > 0) {
      setSelectedDate(formatDateToYYYYMMDD(newSundays[0]));
    }
  };

  const handleClassChange = (classId: string) => {
    resetEditing();
    setSelectedClass(classId);
  };

  const handleDateChange = (date: string) => {
    resetEditing();
    setSelectedDate(date);
  };

  // What is already saved for this class and date.
  const { data: savedAttendance, isLoading: savedAttendanceLoading } = useQuery({
    queryKey: ['saved-attendance', selectedClass, selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('*')
        .eq('class_id', selectedClass)
        .eq('date', selectedDate);

      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedClass && !!selectedDate,
  });

  const { data: savedMass, isLoading: savedMassLoading } = useQuery({
    queryKey: ['saved-mass-attendance', selectedClass, selectedDate],
    queryFn: async () => {
      const studentIds = classStudents.map(s => s.id);
      const { data, error } = await supabase
        .from('mass_attendance')
        .select('*')
        .in('student_id', studentIds)
        .eq('date', selectedDate);

      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedDate && classStudents.length > 0,
  });

  const hasSaved = (savedAttendance?.length ?? 0) > 0 || (savedMass?.length ?? 0) > 0;
  const savedLoading = savedAttendanceLoading || savedMassLoading;

  const startEditing = () => {
    if (!classStudents.length) return;
    setRecords(
      classStudents.map(student => {
        const attendance = savedAttendance?.find(r => r.student_id === student.id);
        const mass = savedMass?.find(r => r.student_id === student.id);
        return {
          studentId: student.id,
          status: (attendance?.status as AttendanceStatus) || 'present',
          note: attendance?.note || '',
          massAttended: mass ? mass.attended : true,
        };
      })
    );
    setIsEditing(true);
  };

  const updateRecord = (studentId: string, changes: Partial<SundayRecord>) => {
    setRecords(current =>
      current.map(record => (record.studentId === studentId ? { ...record, ...changes } : record))
    );
  };

  const handleSave = async () => {
    if (!selectedClass || !selectedDate || records.length === 0) {
      toast.error('Dữ liệu không hợp lệ');
      return;
    }

    setIsSaving(true);
    try {
      // One call saves catechism and Mass attendance together, or neither.
      const { error } = await supabase.rpc('save_sunday_attendance', {
        p_class_id: selectedClass,
        p_date: selectedDate,
        p_records: records.map(record => ({
          student_id: record.studentId,
          status: record.status,
          note: record.note,
          attended: record.massAttended,
        })),
      });

      if (error) throw error;

      toast.success('Lưu điểm danh thành công!');
      setIsEditing(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['saved-attendance'] }),
        queryClient.invalidateQueries({ queryKey: ['saved-mass-attendance'] }),
        queryClient.invalidateQueries({ queryKey: ['attendance-records'] }),
        queryClient.invalidateQueries({ queryKey: ['mass-attendance'] }),
      ]);
    } catch (error) {
      console.error('Error saving attendance:', error);
      toast.error('Lỗi khi lưu điểm danh');
    } finally {
      setIsSaving(false);
    }
  };

  // Counts follow what is on screen: the rows being edited, or the saved records.
  const statusesShown: AttendanceStatus[] = isEditing
    ? records.map(r => r.status)
    : classStudents.flatMap(s => {
        const saved = savedAttendance?.find(r => r.student_id === s.id);
        return saved ? [saved.status as AttendanceStatus] : [];
      });
  const stats = {
    present: statusesShown.filter(status => status === 'present' || status === 'late').length,
    absent: statusesShown.filter(status => status === 'absent').length,
    excused: statusesShown.filter(status => status === 'excused').length,
  };
  const massShown: boolean[] = isEditing
    ? records.map(r => r.massAttended)
    : classStudents.flatMap(s => {
        const saved = savedMass?.find(r => r.student_id === s.id);
        return saved ? [saved.attended] : [];
      });
  const massAttendedCount = massShown.filter(attended => attended).length;
  const massAbsentCount = massShown.length - massAttendedCount;
  const showStats = isEditing || hasSaved;

  const isLoading = classesLoading || studentsLoading;

  return (
    <MainLayout
      title="Điểm danh"
      subtitle="Điểm danh Giáo lý và Thánh lễ"
    >
      <div className="space-y-6">
        <ExportAttendanceDialog
          open={isExportDialogOpen}
          onOpenChange={setIsExportDialogOpen}
          classes={classes || []}
        />

        {/* Selection */}
        <Card variant="flat" className="border-border/80 bg-card/80">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-1 flex-col gap-4 md:flex-row md:items-end">
                <div className="max-w-xs flex-1 space-y-2">
                  <label htmlFor="attendance-class" className="text-sm font-medium">Chọn lớp</label>
                  <Select value={selectedClass} onValueChange={handleClassChange}>
                    <SelectTrigger id="attendance-class" >
                      <SelectValue placeholder="Chọn lớp để điểm danh" />
                    </SelectTrigger>
                    <SelectContent>
                      {(classes || []).map(cls => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="max-w-[100px] flex-1 space-y-2">
                  <label htmlFor="attendance-year" className="text-sm font-medium">Năm</label>
                  <Select value={String(selectedYear)} onValueChange={handleYearChange}>
                    <SelectTrigger id="attendance-year" >
                      <SelectValue placeholder="Năm" />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map(y => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="max-w-[130px] flex-1 space-y-2">
                  <label htmlFor="attendance-month" className="text-sm font-medium">Tháng</label>
                  <Select value={String(selectedMonth)} onValueChange={handleMonthChange}>
                    <SelectTrigger id="attendance-month" >
                      <SelectValue placeholder="Tháng" />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map(m => (
                        <SelectItem key={m.value} value={String(m.value)}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="max-w-[150px] flex-1 space-y-2">
                  <label htmlFor="attendance-date" className="text-sm font-medium">Ngày (Chủ nhật)</label>
                  <Select value={selectedDate} onValueChange={handleDateChange}>
                    <SelectTrigger id="attendance-date" >
                      <SelectValue placeholder="Chọn ngày" />
                    </SelectTrigger>
                    <SelectContent>
                      {sundays.map(sunday => {
                        const dateStr = formatDateToYYYYMMDD(sunday);
                        return (
                          <SelectItem key={dateStr} value={dateStr}>
                            {format(sunday, 'dd/MM/yyyy')}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button variant="outline"  onClick={() => setIsExportDialogOpen(true)}>
                <Download className="mr-2 h-4 w-4" />
                Xuất báo cáo
              </Button>
            </div>
          </CardContent>
        </Card>

        {!selectedClass ? (
          <Card variant="elevated">
            <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary"><Database className="h-5 w-5" aria-hidden="true" /></div>
              <h3 className="font-medium text-foreground">Chọn lớp để điểm danh</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Vui lòng chọn lớp học từ danh sách phía trên
              </p>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="p-6"><ListSkeleton /></div>
        ) : classStudents.length === 0 ? (
          <Card variant="elevated">
            <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary"><Users className="h-5 w-5" aria-hidden="true" /></div>
              <h3 className="font-medium text-foreground">Lớp chưa có đoàn viên</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Vui lòng thêm đoàn viên vào lớp trước khi điểm danh
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {showStats && (
              <Card>
                <CardContent className="grid p-0 xl:grid-cols-2 xl:divide-x">
                  <section className="p-5" aria-label="Thống kê giáo lý">
                    <div className="mb-4 flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold text-foreground">Giáo lý</h3>
                      <span className="text-xs text-muted-foreground">Tổng: {classStudents.length}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <StatItem icon={CheckCircle2} value={stats.present} label="Có mặt" tone="success" />
                      <StatItem icon={XCircle} value={stats.absent} label="Vắng" tone="destructive" />
                      <StatItem icon={AlertCircle} value={stats.excused} label="Có phép" tone="muted" />
                    </div>
                  </section>
                  <section className="border-t p-5 xl:border-t-0" aria-label="Thống kê Thánh lễ">
                    <div className="mb-4 flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold text-foreground">Thánh lễ</h3>
                      <span className="text-xs text-muted-foreground">Tổng: {classStudents.length}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <StatItem icon={CheckCircle2} value={massAttendedCount} label="Tham dự" tone="success" />
                      <StatItem icon={XCircle} value={massAbsentCount} label="Không tham dự" tone="destructive" />
                    </div>
                  </section>
                </CardContent>
              </Card>
            )}

            <Card variant="elevated">
              <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <Users className="h-5 w-5" aria-hidden="true" />
                      {selectedClassInfo?.name} - Chủ nhật {format(parseISO(selectedDate), 'dd/MM/yyyy')}
                    </CardTitle>
                    <div className="mt-2 flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-semibold text-foreground">
                          {sessionTime}
                        </span>
                        <span>•</span>
                        <span className="font-medium">{classStudents.length} đoàn viên</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Thánh lễ và giáo lý được lưu cùng một lần cho Chủ nhật này.
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {!canManageSelectedClass ? (
                      <Badge variant="outline">Chỉ xem</Badge>
                    ) : isEditing ? (
                      <>
                        <Button variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>
                          Hủy
                        </Button>
                        <Button variant="success" onClick={handleSave} disabled={isSaving}>
                          {isSaving ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                          )}
                          Lưu
                        </Button>
                      </>
                    ) : hasSaved ? (
                      <Button
                        variant="outline"
                        className="border-primary text-primary hover:bg-primary/5"
                        onClick={() => setShowEditConfirm(true)}
                      >
                        <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
                        Chỉnh sửa điểm danh
                      </Button>
                    ) : (
                      <Button onClick={startEditing} disabled={savedLoading}>
                        <Calendar className="mr-2 h-4 w-4" aria-hidden="true" />
                        Bắt đầu điểm danh
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">STT</TableHead>
                        <TableHead>Họ và tên</TableHead>
                        <TableHead className="text-center">Thánh lễ</TableHead>
                        <TableHead className="text-center">Giáo lý</TableHead>
                        <TableHead>Ghi chú</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {classStudents.map((student, index) => {
                        const editing = isEditing ? records.find(r => r.studentId === student.id) : undefined;
                        const savedAttendanceRow = savedAttendance?.find(r => r.student_id === student.id);
                        const savedMassRow = savedMass?.find(r => r.student_id === student.id);

                        return (
                          <TableRow key={student.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">{student.name}</TableCell>

                            {/* Mass */}
                            <TableCell>
                              <div className="flex justify-center">
                                {editing ? (
                                  <Checkbox
                                    checked={editing.massAttended}
                                    onCheckedChange={checked =>
                                      updateRecord(student.id, { massAttended: checked === true })
                                    }
                                    aria-label={`Thánh lễ: ${student.name}`}
                                  />
                                ) : savedMassRow ? (
                                  savedMassRow.attended ? (
                                    <Badge variant="present">Có tham dự</Badge>
                                  ) : (
                                    <Badge variant="absent">Không tham dự</Badge>
                                  )
                                ) : (
                                  <Badge variant="outline">Chưa ghi nhận</Badge>
                                )}
                              </div>
                            </TableCell>

                            {/* Catechism */}
                            <TableCell>
                              <div className="flex justify-center gap-2">
                                {editing ? (
                                  <>
                                    <Button
                                      size="sm"
                                      variant={editing.status === 'present' ? 'success' : 'outline'}
                                      onClick={() => updateRecord(student.id, { status: 'present' })}
                                      aria-label={`Đánh dấu ${student.name} có mặt`}
                                      title="Có mặt"
                                    >
                                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant={editing.status === 'absent' ? 'destructive' : 'outline'}
                                      onClick={() => updateRecord(student.id, { status: 'absent' })}
                                      aria-label={`Đánh dấu ${student.name} vắng`}
                                      title="Vắng"
                                    >
                                      <XCircle className="h-4 w-4" aria-hidden="true" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant={editing.status === 'excused' ? 'secondary' : 'outline'}
                                      onClick={() => updateRecord(student.id, { status: 'excused' })}
                                      aria-label={`Đánh dấu ${student.name} có phép`}
                                      title="Có phép"
                                    >
                                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                                    </Button>
                                  </>
                                ) : savedAttendanceRow ? (
                                  <StatusBadge status={savedAttendanceRow.status as AttendanceStatus} />
                                ) : (
                                  <Badge variant="outline">Chưa điểm danh</Badge>
                                )}
                              </div>
                            </TableCell>

                            {/* Note */}
                            <TableCell>
                              {editing ? (
                                <Textarea
                                  placeholder="Ghi chú..."
                                  className="min-h-[36px] resize-none"
                                  value={editing.note}
                                  onChange={e => updateRecord(student.id, { note: e.target.value })}
                                  aria-label={`Ghi chú: ${student.name}`}
                                />
                              ) : (
                                <span className="text-sm text-muted-foreground">{savedAttendanceRow?.note || '-'}</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Edit confirmation */}
        <AlertDialog open={showEditConfirm} onOpenChange={setShowEditConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận chỉnh sửa điểm danh</AlertDialogTitle>
              <AlertDialogDescription>
                Dữ liệu điểm danh ngày {format(parseISO(selectedDate), 'dd/MM/yyyy')} đã được lưu.
                Bạn có chắc chắn muốn chỉnh sửa kết quả này không?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                className="bg-primary text-primary-foreground hover:bg-primary-hover"
                onClick={() => {
                  setShowEditConfirm(false);
                  startEditing();
                }}
              >
                Chỉnh sửa
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
