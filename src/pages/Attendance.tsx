import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelectedClass } from '@/hooks/useSelectedClass';
import { SundayPicker } from '@/components/attendance/SundayPicker';
import { AttendanceMobileList } from '@/components/attendance/AttendanceMobileList';
import { MobileActionBar } from '@/components/common/MobileActionBar';
import { useIsMobile } from '@/hooks/use-mobile';
import { latestSunday, toISODate } from '@/lib/sundays';
import { MainLayout } from '@/components/layout/MainLayout';
import { FilterBar } from '@/components/common/FilterBar';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
    <div className="flex items-center gap-3 rounded-xl bg-muted/40 p-2.5 sm:p-3">
      <div className={cn('hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:flex', colors.tile)}>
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
  // Links from the class page pass ?classId=, which wins over the remembered class.
  const [searchParams] = useSearchParams();
  const [selectedClass, setSelectedClass] = useSelectedClass(classes, { initial: searchParams.get('classId') || '' });
  const [selectedDate, setSelectedDate] = useState<string>(() => toISODate(latestSunday()));

  const isMobile = useIsMobile();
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

  // Sundays this class already has attendance for, marked in the date picker.
  const { data: recordedDates } = useQuery({
    queryKey: ['attendance-dates', selectedClass],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('date')
        .eq('class_id', selectedClass);
      if (error) throw error;
      return new Set((data || []).map(row => row.date));
    },
    enabled: !!selectedClass,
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
        queryClient.invalidateQueries({ queryKey: ['attendance-dates'] }),
        queryClient.invalidateQueries({ queryKey: ['latest-attendance-summary'] }),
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
        <FilterBar>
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
                <div className="space-y-2">
                  <span className="text-sm font-medium">Chủ nhật</span>
                  <SundayPicker value={selectedDate} onChange={handleDateChange} recordedDates={recordedDates} />
                </div>
              </div>              <Button variant="outline"  onClick={() => setIsExportDialogOpen(true)}>
                <Download className="mr-2 h-4 w-4" />
                Xuất báo cáo
              </Button>
            </div>
        </FilterBar>

        {!selectedClass ? (
          <Card variant="elevated" className="p-6">
            <EmptyState
              icon={Database}
              title="Chọn lớp để điểm danh"
              description="Vui lòng chọn lớp học từ danh sách phía trên"
            />
          </Card>
        ) : isLoading ? (
          <div className="p-6"><ListSkeleton /></div>
        ) : classStudents.length === 0 ? (
          <Card variant="elevated" className="p-6">
            <EmptyState
              icon={Users}
              title="Lớp chưa có đoàn viên"
              description="Vui lòng thêm đoàn viên vào lớp trước khi điểm danh"
            />
          </Card>
        ) : (
          <div className="space-y-6">
            {/* On a phone the counts sit in the bottom bar while editing, so the list starts higher. */}
            {showStats && !(isMobile && isEditing) && (
              <Card>
                <CardContent className="grid p-0 xl:grid-cols-2 xl:divide-x">
                  <section className="p-4 sm:p-5" aria-label="Thống kê giáo lý">
                    <div className="mb-4 flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold text-foreground">Giáo lý</h3>
                      <span className="text-xs text-muted-foreground">Tổng: {classStudents.length}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <StatItem icon={CheckCircle2} value={stats.present} label="Có mặt" tone="success" />
                      <StatItem icon={XCircle} value={stats.absent} label="Vắng" tone="destructive" />
                      <StatItem icon={AlertCircle} value={stats.excused} label="Có phép" tone="muted" />
                    </div>
                  </section>
                  <section className="border-t p-4 sm:p-5 xl:border-t-0" aria-label="Thống kê Thánh lễ">
                    <div className="mb-4 flex items-baseline justify-between">
                      <h3 className="text-sm font-semibold text-foreground">Thánh lễ</h3>
                      <span className="text-xs text-muted-foreground">Tổng: {classStudents.length}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <StatItem icon={CheckCircle2} value={massAttendedCount} label="Tham dự" tone="success" />
                      <StatItem icon={XCircle} value={massAbsentCount} label="Không tham dự" tone="destructive" />
                    </div>
                  </section>
                </CardContent>
              </Card>
            )}

            <Card variant="elevated">
              <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" aria-hidden="true" />
                      Chủ nhật {format(parseISO(selectedDate), 'dd/MM/yyyy')}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {sessionTime} · {classStudents.length} đoàn viên
                      {isEditing && ' · Thánh lễ và giáo lý được lưu cùng một lần.'}
                    </CardDescription>
                  </div>                  <div className="flex shrink-0 gap-2">
                    {!canManageSelectedClass ? (
                      <Badge variant="outline">Chỉ xem</Badge>
                    ) : isEditing ? (
                      isMobile ? null : <>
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
                {isMobile ? (
                  <AttendanceMobileList
                    students={classStudents}
                    editingOf={id => (isEditing ? records.find(r => r.studentId === id) : undefined)}
                    savedOf={id => {
                      const attendance = savedAttendance?.find(r => r.student_id === id);
                      const mass = savedMass?.find(r => r.student_id === id);
                      return {
                        status: attendance?.status as AttendanceStatus | undefined,
                        note: attendance?.note,
                        massAttended: mass ? mass.attended : undefined,
                      };
                    }}
                    onChange={updateRecord}
                  />
                ) : (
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
                )}
              </CardContent>
            </Card>

            {isMobile && isEditing && canManageSelectedClass && (
              <MobileActionBar>
                <Button variant="outline" className="h-11 flex-1" onClick={() => setIsEditing(false)} disabled={isSaving}>
                  Hủy
                </Button>
                <Button variant="success" className="h-11 flex-[2]" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  Lưu ({stats.present}/{classStudents.length} có mặt)
                </Button>
              </MobileActionBar>
            )}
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
