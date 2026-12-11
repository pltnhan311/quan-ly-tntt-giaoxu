import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useClasses } from '@/hooks/useClasses';
import { useStudents } from '@/hooks/useStudents';
import { useMyProfile } from '@/hooks/useMyProfile';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, CheckCircle2, XCircle, AlertCircle, Save, Users, Church, Loader2, Database, Download, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { ExportAttendanceDialog } from '@/components/attendance/ExportAttendanceDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

interface AttendanceRecord {
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  note: string;
}

interface MassRecord {
  studentId: string;
  studentName: string;
  attended: boolean;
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

export default function Attendance() {
  const { user, userRole } = useAuth();
  const queryClient = useQueryClient();
  const { data: myProfile } = useMyProfile(user?.id);
  const { data: classes, isLoading: classesLoading } = useClasses();
  const [selectedClass, setSelectedClass] = useState<string>('');
  
  const defaultSunday = getClosestSunday(new Date());
  const currentYear = defaultSunday.getFullYear();
  const [selectedMonth, setSelectedMonth] = useState<number>(defaultSunday.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(defaultSunday.getFullYear());
  const [selectedDate, setSelectedDate] = useState<string>(formatDateToYYYYMMDD(defaultSunday));
  
  const [isAttending, setIsAttending] = useState(false);
  const [isMassRecording, setIsMassRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showEditConfirm, setShowEditConfirm] = useState(false);
  const [showMassEditConfirm, setShowMassEditConfirm] = useState(false);

  // Edits belong to one class and one date. Leave edit mode when either changes,
  // otherwise the edited rows would be saved onto the newly selected date.
  const resetEditing = () => {
    setIsAttending(false);
    setIsMassRecording(false);
  };

  const { data: students, isLoading: studentsLoading } = useStudents(selectedClass || undefined);

  const classStudents = students || [];
  const selectedClassInfo = classes?.find(c => c.id === selectedClass);

  // Admins record every class. Everyone else records only the classes they teach.
  // (A branch leader can view the other classes of the branch, but the database refuses their edits.)
  const canManageSelectedClass =
    userRole === 'admin' || !!myProfile?.classes.some(c => c.id === selectedClass);

  const years = [currentYear - 1, currentYear, currentYear + 1];
  const months = [
    { value: 0, label: 'Tháng 1' },
    { value: 1, label: 'Tháng 2' },
    { value: 2, label: 'Tháng 3' },
    { value: 3, label: 'Tháng 4' },
    { value: 4, label: 'Tháng 5' },
    { value: 5, label: 'Tháng 6' },
    { value: 6, label: 'Tháng 7' },
    { value: 7, label: 'Tháng 8' },
    { value: 8, label: 'Tháng 9' },
    { value: 9, label: 'Tháng 10' },
    { value: 10, label: 'Tháng 11' },
    { value: 11, label: 'Tháng 12' },
  ];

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

  const sundays = getSundaysInMonth(selectedYear, selectedMonth);

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [massRecords, setMassRecords] = useState<MassRecord[]>([]);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  // Load saved attendance records from DB
  const { data: savedAttendanceRecords, refetch: refetchAttendance, isLoading: savedAttendanceLoading } = useQuery({
    queryKey: ['saved-attendance', selectedClass, selectedDate],
    queryFn: async () => {
      if (!selectedClass || !selectedDate) return [];
      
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

  // Load saved mass attendance records from DB
  const { data: savedMassRecords, isLoading: savedMassLoading } = useQuery({
    queryKey: ['saved-mass-attendance', selectedClass, selectedDate],
    queryFn: async () => {
      if (!selectedDate || !classStudents.length) return [];
      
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

  const handleClassChange = (classId: string) => {
    resetEditing();
    setSelectedClass(classId);
  };

  const handleDateChange = (date: string) => {
    resetEditing();
    setSelectedDate(date);
  };

  const startAttendance = () => {
    if (!classStudents.length) return;
    setAttendanceRecords(
      classStudents.map(s => {
        const saved = savedAttendanceRecords?.find(r => r.student_id === s.id);
        return {
          studentId: s.id,
          studentName: s.name,
          status: (saved?.status as AttendanceStatus) || 'present',
          note: saved?.note || ''
        };
      })
    );
    setIsAttending(true);
  };

  const startMassRecording = () => {
    if (!classStudents.length) return;
    setMassRecords(
      classStudents.map(s => {
        const saved = savedMassRecords?.find(r => r.student_id === s.id);
        return {
          studentId: s.id,
          studentName: s.name,
          attended: saved ? saved.attended : true
        };
      })
    );
    setIsMassRecording(true);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(records =>
      records.map(r =>
        r.studentId === studentId ? { ...r, status } : r
      )
    );
  };

  const handleNoteChange = (studentId: string, note: string) => {
    setAttendanceRecords(records =>
      records.map(r =>
        r.studentId === studentId ? { ...r, note } : r
      )
    );
  };

  const handleMassToggle = (studentId: string) => {
    setMassRecords(records =>
      records.map(r =>
        r.studentId === studentId ? { ...r, attended: !r.attended } : r
      )
    );
  };

  const handleSaveAttendance = async () => {
    if (!selectedClass || !selectedDate || attendanceRecords.length === 0) {
      toast.error('Dữ liệu không hợp lệ');
      return;
    }

    setIsSaving(true);
    try {
      // One atomic write. (student_id, date) is unique, so this replaces the day's records.
      const recordsToSave = attendanceRecords.map(record => ({
        student_id: record.studentId,
        class_id: selectedClass,
        date: selectedDate,
        status: record.status,
        note: record.note.trim() || null,
        recorded_by: user?.id || null,
      }));

      const { error } = await supabase
        .from('attendance_records')
        .upsert(recordsToSave, { onConflict: 'student_id,date' });

      if (error) throw error;

      toast.success('Lưu điểm danh Giáo lý thành công!');
      setIsAttending(false);
      // Reload saved records from DB
      refetchAttendance();
    } catch (error) {
      console.error('Error saving attendance:', error);
      toast.error('Lỗi khi lưu điểm danh');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveMass = async () => {
    if (!selectedDate || massRecords.length === 0) {
      toast.error('Dữ liệu không hợp lệ');
      return;
    }

    setIsSaving(true);
    try {
      const recordsToSave = massRecords.map(record => ({
        student_id: record.studentId,
        date: selectedDate,
        attended: record.attended,
        recorded_by: user?.id || null,
      }));

      const { error } = await supabase
        .from('mass_attendance')
        .upsert(recordsToSave, { onConflict: 'student_id,date' });

      if (error) throw error;

      toast.success('Lưu điểm danh Thánh lễ thành công!');
      setIsMassRecording(false);
      await queryClient.invalidateQueries({ queryKey: ['saved-mass-attendance'] });
    } catch (error) {
      console.error('Error saving mass attendance:', error);
      toast.error('Lỗi khi lưu điểm danh');
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (status: AttendanceStatus) => {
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
  };

  // Counts follow what is on screen: the rows being edited, or the saved records.
  const statusesShown: AttendanceStatus[] = isAttending
    ? attendanceRecords.map(r => r.status)
    : classStudents.flatMap(s => {
        const saved = savedAttendanceRecords?.find(r => r.student_id === s.id);
        return saved ? [saved.status as AttendanceStatus] : [];
      });
  const stats = {
    present: statusesShown.filter(status => status === 'present' || status === 'late').length,
    absent: statusesShown.filter(status => status === 'absent').length,
    excused: statusesShown.filter(status => status === 'excused').length,
  };
  const showAttendanceStats = isAttending || (savedAttendanceRecords?.length ?? 0) > 0;

  const massShown: boolean[] = isMassRecording
    ? massRecords.map(r => r.attended)
    : classStudents.flatMap(s => {
        const saved = savedMassRecords?.find(r => r.student_id === s.id);
        return saved ? [saved.attended] : [];
      });
  const massStats = {
    attended: massShown.filter(attended => attended).length,
    notAttended: massShown.filter(attended => !attended).length,
  };
  const showMassStats = isMassRecording || (savedMassRecords?.length ?? 0) > 0;

  const isLoading = classesLoading || studentsLoading;

  return (
    <MainLayout 
      title="Điểm danh" 
      subtitle="Điểm danh Giáo lý và Thánh lễ"
    >
      <div className="space-y-8">
        {/* Export Dialog */}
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
                    <SelectTrigger id="attendance-class" className="h-11">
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
                    <SelectTrigger id="attendance-year" className="h-11">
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
                    <SelectTrigger id="attendance-month" className="h-11">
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
                    <SelectTrigger id="attendance-date" className="h-11">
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
              <Button variant="outline" className="h-11" onClick={() => setIsExportDialogOpen(true)}>
                <Download className="mr-2 h-4 w-4" />
                Xuất báo cáo
              </Button>
            </div>
          </CardContent>
        </Card>

        {!selectedClass ? (
          <Card variant="flat" className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Database className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Chọn lớp để điểm danh</h3>
              <p className="text-muted-foreground text-center">
                Vui lòng chọn lớp học từ danh sách phía trên
              </p>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : classStudents.length === 0 ? (
          <Card variant="flat" className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Lớp chưa có học viên</h3>
              <p className="text-muted-foreground text-center">
                Vui lòng thêm học viên vào lớp trước khi điểm danh
              </p>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="catechism" className="space-y-6">
            <TabsList className="grid h-11 w-full grid-cols-2 bg-muted/70 p-1 lg:w-[420px]">
              <TabsTrigger value="catechism" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Điểm danh trực tiếp
              </TabsTrigger>
              <TabsTrigger value="mass" className="flex items-center gap-2">
                <Church className="h-4 w-4" />
                Thánh lễ
              </TabsTrigger>
            </TabsList>

            {/* Catechism Attendance Tab */}
            <TabsContent value="catechism" className="space-y-6">
              {showAttendanceStats && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Card className="border-success/20 bg-success/5">
                    <CardContent className="flex items-center gap-3 p-4">
                      <CheckCircle2 className="h-8 w-8 text-success" />
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stats.present}</p>
                        <p className="text-sm text-muted-foreground">Có mặt</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-destructive/20 bg-destructive/5">
                    <CardContent className="flex items-center gap-3 p-4">
                      <XCircle className="h-8 w-8 text-destructive" />
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stats.absent}</p>
                        <p className="text-sm text-muted-foreground">Vắng</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-muted-foreground/20 bg-muted/50">
                    <CardContent className="flex items-center gap-3 p-4">
                      <AlertCircle className="h-8 w-8 text-muted-foreground" />
                      <div>
                        <p className="text-2xl font-bold text-foreground">{stats.excused}</p>
                        <p className="text-sm text-muted-foreground">Có phép</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              <Card variant="elevated">
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                          <CardTitle className="flex items-center gap-2 text-xl">
                        <Users className="h-5 w-5 text-primary" />
                        {selectedClassInfo?.name} - Điểm danh Giáo lý (Trực tiếp)
                      </CardTitle>
                      <div className="mt-2 flex flex-col gap-1.5">
                        <div className="flex items-center flex-wrap gap-2 text-sm text-muted-foreground">
                          <span className="font-semibold text-foreground bg-primary/10 px-2 py-0.5 rounded text-xs">
                            {selectedClassInfo?.schedule || 'CN | 9:00 - 10:30'}
                          </span>
                          <span>•</span>
                          <span className="font-medium">{classStudents.length} đoàn viên</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Giáo lý viên hoặc Admin tích chọn trạng thái chuyên cần cho đoàn viên.
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {!canManageSelectedClass ? (
                        <Badge variant="outline">{'Ch\u1EC9 xem'}</Badge>
                      ) : isAttending ? (
                        <>
                          <Button variant="outline" onClick={() => setIsAttending(false)} disabled={isSaving}>
                            Hủy
                          </Button>
                          <Button variant="success" onClick={handleSaveAttendance} disabled={isSaving}>
                            {isSaving ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="mr-2 h-4 w-4" />
                            )}
                            Lưu
                          </Button>
                        </>
                      ) : savedAttendanceRecords && savedAttendanceRecords.length > 0 ? (
                        <Button variant="outline" className="border-primary text-primary hover:bg-primary/5" onClick={() => setShowEditConfirm(true)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Chỉnh sửa điểm danh
                        </Button>
                      ) : (
                        <Button variant="gold" onClick={startAttendance} disabled={savedAttendanceLoading}>
                          <Calendar className="mr-2 h-4 w-4" />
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
                        <TableHead className="text-center">Trạng thái</TableHead>
                        <TableHead>Ghi chú</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {classStudents.map((student, index) => {
                        // Find saved record from DB
                        const savedRecord = savedAttendanceRecords?.find(
                          r => r.student_id === student.id
                        );
                        
                        // Use saved record if exists and not currently editing, otherwise use local state
                        const currentRecord = isAttending 
                          ? attendanceRecords.find(r => r.studentId === student.id) || {
                              studentId: student.id,
                              studentName: student.name,
                              status: savedRecord?.status as AttendanceStatus || 'present',
                              note: savedRecord?.note || ''
                            }
                          : savedRecord ? {
                              studentId: student.id,
                              studentName: student.name,
                              status: savedRecord.status as AttendanceStatus,
                              note: savedRecord.note || ''
                            } : {
                              studentId: student.id,
                              studentName: student.name,
                              status: 'present' as AttendanceStatus,
                              note: ''
                            };

                        return (
                          <TableRow key={student.id}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">{currentRecord.studentName}</TableCell>
                            <TableCell>
                              {isAttending ? (
                                <div className="flex justify-center gap-2">
                                  <Button
                                    size="sm"
                                    variant={currentRecord.status === 'present' ? 'success' : 'outline'}
                                    onClick={() => handleStatusChange(student.id, 'present')}
                                    aria-label={`Đánh dấu ${student.name} có mặt`}
                                    title="Có mặt"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={currentRecord.status === 'absent' ? 'destructive' : 'outline'}
                                    onClick={() => handleStatusChange(student.id, 'absent')}
                                    aria-label={`Đánh dấu ${student.name} vắng`}
                                    title="Vắng"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={currentRecord.status === 'excused' ? 'secondary' : 'outline'}
                                    onClick={() => handleStatusChange(student.id, 'excused')}
                                    aria-label={`Đánh dấu ${student.name} có phép`}
                                    title="Có phép"
                                  >
                                    <AlertCircle className="h-4 w-4" />
                                  </Button>
                                </div>
                              ) : savedRecord ? (
                                <div className="flex justify-center items-center gap-2">
                                  {getStatusBadge(currentRecord.status)}
                                </div>
                              ) : (
                                <div className="flex justify-center">
                                  <Badge variant="outline">Chưa điểm danh</Badge>
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              {isAttending ? (
                                <Textarea
                                  placeholder="Ghi chú..."
                                  className="min-h-[36px] resize-none"
                                  value={currentRecord.note}
                                  onChange={(e) => handleNoteChange(student.id, e.target.value)}
                                />
                              ) : (
                                <span className="text-sm text-muted-foreground">{currentRecord.note || '-'}</span>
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

              
            </TabsContent>

            {/* Mass Attendance Tab */}
            <TabsContent value="mass" className="space-y-6">
              {showMassStats && (
                <div className="grid max-w-md grid-cols-2 gap-4">
                  <Card className="border-success/20 bg-success/5">
                    <CardContent className="flex items-center gap-3 p-4">
                      <CheckCircle2 className="h-8 w-8 text-success" />
                      <div>
                        <p className="text-2xl font-bold text-foreground">{massStats.attended}</p>
                        <p className="text-sm text-muted-foreground">Tham dự</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-destructive/20 bg-destructive/5">
                    <CardContent className="flex items-center gap-3 p-4">
                      <XCircle className="h-8 w-8 text-destructive" />
                      <div>
                        <p className="text-2xl font-bold text-foreground">{massStats.notAttended}</p>
                        <p className="text-sm text-muted-foreground">Không tham dự</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              <Card variant="elevated">
                <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                          <CardTitle className="flex items-center gap-2 text-xl">
                        <Church className="h-5 w-5 text-primary" />
                        {selectedClassInfo?.name} - Tham dự Thánh lễ
                      </CardTitle>
                      <div className="mt-2 flex flex-col gap-1.5">
                        <div className="flex items-center flex-wrap gap-2 text-sm text-muted-foreground">
                          <span className="font-semibold text-foreground bg-primary/10 px-2 py-0.5 rounded text-xs">
                            Chủ nhật
                          </span>
                          <span>•</span>
                          <span className="font-medium">{classStudents.length} đoàn viên</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Ghi nhận việc tham dự Thánh lễ Chúa nhật của đoàn viên.
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {!canManageSelectedClass ? (
                        <Badge variant="outline">{'Ch\u1EC9 xem'}</Badge>
                      ) : isMassRecording ? (
                        <>
                          <Button variant="outline" onClick={() => setIsMassRecording(false)} disabled={isSaving}>
                            Hủy
                          </Button>
                          <Button variant="success" onClick={handleSaveMass} disabled={isSaving}>
                            {isSaving ? (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="mr-2 h-4 w-4" />
                            )}
                            Lưu
                          </Button>
                        </>
                      ) : savedMassRecords && savedMassRecords.length > 0 ? (
                        <Button variant="outline" className="border-primary text-primary hover:bg-primary/5" onClick={() => setShowMassEditConfirm(true)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Chỉnh sửa ghi nhận
                        </Button>
                      ) : (
                        <Button variant="gold" onClick={startMassRecording} disabled={savedMassLoading}>
                          <Church className="mr-2 h-4 w-4" />
                          Ghi nhận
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
                        <TableHead className="text-center">Tham dự</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(isMassRecording 
                        ? massRecords 
                        : classStudents.map(s => {
                            const saved = savedMassRecords?.find(r => r.student_id === s.id);
                            return {
                              studentId: s.id,
                              studentName: s.name,
                              attended: saved ? saved.attended : false,
                              hasRecord: !!saved
                            };
                          })
                      ).map((record, index) => {
                        return (
                          <TableRow key={record.studentId}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell className="font-medium">{record.studentName}</TableCell>
                            <TableCell>
                              <div className="flex justify-center">
                                {isMassRecording ? (
                                  <Checkbox
                                    checked={record.attended}
                                    onCheckedChange={() => handleMassToggle(record.studentId)}
                                  />
                                ) : 'hasRecord' in record && record.hasRecord ? (
                                  record.attended ? (
                                    <Badge className="bg-green-500 text-white">Có tham dự</Badge>
                                  ) : (
                                    <Badge variant="destructive">Không tham dự</Badge>
                                  )
                                ) : (
                                  <Badge variant="outline">Chưa ghi nhận</Badge>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
        {/* Catechism Edit Confirmation Dialog */}
        <AlertDialog open={showEditConfirm} onOpenChange={setShowEditConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận chỉnh sửa điểm danh</AlertDialogTitle>
              <AlertDialogDescription>
                Dữ liệu điểm danh Giáo lý cho ngày {format(new Date(selectedDate), 'dd/MM/yyyy')} đã được lưu. Bạn có chắc chắn muốn chỉnh sửa kết quả này không?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => {
                  setShowEditConfirm(false);
                  startAttendance();
                }}
              >
                Chỉnh sửa
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Mass Edit Confirmation Dialog */}
        <AlertDialog open={showMassEditConfirm} onOpenChange={setShowMassEditConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xác nhận chỉnh sửa tham dự Thánh lễ</AlertDialogTitle>
              <AlertDialogDescription>
                Dữ liệu tham dự Thánh lễ cho ngày {format(new Date(selectedDate), 'dd/MM/yyyy')} đã được lưu. Bạn có chắc chắn muốn chỉnh sửa kết quả này không?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => {
                  setShowMassEditConfirm(false);
                  startMassRecording();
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
