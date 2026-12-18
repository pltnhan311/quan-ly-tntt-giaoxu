import { useMemo, useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { rateLevel } from '@/lib/rate';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useClasses } from '@/hooks/useClasses';
import { useSelectedClass } from '@/hooks/useSelectedClass';
import { useActiveAcademicYear } from '@/hooks/useAcademicYears';
import { termOfDate, termRangeLabel } from '@/lib/terms';
import { useStudents } from '@/hooks/useStudents';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/fetchAll';
import { useClassScores } from '@/hooks/useScores';
import { buildScoreIndex, rankOf, round1, studentAverages } from '@/lib/scoring';
import { ScoreBadge } from '@/components/scores/ScoreBadge';
import { 
  BarChart3, 
  Users, 
  TrendingUp, 
  Church,
  Loader2
} from 'lucide-react';

export default function Reports() {
  const { data: classes, isLoading: classesLoading } = useClasses();
  const [selectedClass, setSelectedClass] = useSelectedClass(classes);
  // Only the chosen class is loaded, not every student of the parish.
  const { data: students, isLoading: studentsLoading } = useStudents(selectedClass || undefined, 'active', !!selectedClass);
  const classStudents = useMemo(() => students ?? [], [students]);
  const selectedClassInfo = classes?.find(c => c.id === selectedClass);

  // Fetch attendance records for selected class
  const { data: attendanceRecords } = useQuery({
    queryKey: ['attendance-records', selectedClass],
    queryFn: async () => {
      if (!selectedClass) return [];
      // A class has well over 1000 attendance rows per year, so read every page.
      return fetchAllRows((from, to) =>
        supabase
          .from('attendance_records')
          .select('*')
          .eq('class_id', selectedClass)
          .order('date')
          .order('id')
          .range(from, to)
      );
    },
    enabled: !!selectedClass,
  });

  // Fetch mass attendance for students in class
  const { data: massRecords } = useQuery({
    queryKey: ['mass-attendance', selectedClass, classStudents.length],
    queryFn: async () => {
      if (!classStudents.length) return [];
      const studentIds = classStudents.map(s => s.id);
      return fetchAllRows((from, to) =>
        supabase
          .from('mass_attendance')
          .select('*')
          .in('student_id', studentIds)
          .order('date')
          .order('id')
          .range(from, to)
      );
    },
    enabled: classStudents.length > 0,
  });

  // Scores of the selected class (same data and cache as the Scores page)
  const { data: scores } = useClassScores(selectedClass || undefined);
  const scoreIndex = useMemo(() => buildScoreIndex(scores ?? []), [scores]);

  // Period for the two attendance tabs: the whole year, a term, or one month that has data.
  // Term dates come from the active academic year (Niên khóa page).
  const [period, setPeriod] = useState<string>('year');
  const [onlyLow, setOnlyLow] = useState(false);
  const monthOptions = useMemo(() => {
    const months = new Set<string>();
    for (const row of [...(attendanceRecords || []), ...(massRecords || [])]) months.add(row.date.slice(0, 7));
    return [...months].sort().reverse();
  }, [attendanceRecords, massRecords]);
  const { data: activeYear } = useActiveAcademicYear();
  const inPeriod = (date: string) => {
    if (period === 'year') return true;
    if (period === 'term1') return termOfDate(date, activeYear) === 1;
    if (period === 'term2') return termOfDate(date, activeYear) === 2;
    return date.startsWith(period);
  };
  const periodLabel =
    period === 'year' ? 'Cả năm' : period === 'term1' ? 'Học kỳ 1' : period === 'term2' ? 'Học kỳ 2' : `Tháng ${Number(period.slice(5))}/${period.slice(0, 4)}`;
  const periodAttendance = (attendanceRecords || []).filter(r => inPeriod(r.date));
  const periodMass = (massRecords || []).filter(r => inPeriod(r.date));
  // "Dưới 50%" uses the same red threshold as everywhere else; lowest first.
  const lowFirst = <T extends { attendanceRate: number; total: number }>(rows: T[]) =>
    onlyLow ? rows.filter(r => r.total > 0 && rateLevel(r.attendanceRate) === 'low').sort((a, b) => a.attendanceRate - b.attendanceRate) : rows;

  // Calculate attendance report
  const attendanceReport = classStudents.map(student => {
    const studentRecords = periodAttendance.filter(r => r.student_id === student.id);
    const totalSessions = studentRecords.length;
    const presentCount = studentRecords.filter(r => r.status === 'present' || r.status === 'late').length;
    const absentCount = studentRecords.filter(r => r.status === 'absent').length;
    const excusedCount = studentRecords.filter(r => r.status === 'excused').length;
    
    return {
      studentId: student.id,
      name: student.name,
      totalSessions,
      presentCount,
      absentCount,
      excusedCount,
      total: totalSessions,
      attendanceRate: totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 0
    };
  });

  // Calculate mass attendance report
  const massAttendanceReport = classStudents.map(student => {
    const studentMass = periodMass.filter(r => r.student_id === student.id);
    const totalMasses = studentMass.length;
    const attendedCount = studentMass.filter(r => r.attended).length;
    
    return {
      studentId: student.id,
      name: student.name,
      totalMasses,
      attendedCount,
      missedCount: totalMasses - attendedCount,
      total: totalMasses,
      attendanceRate: totalMasses > 0 ? Math.round((attendedCount / totalMasses) * 100) : 0
    };
  });

  // Term and year averages, calculated the same way as on the Scores page
  const scoreReport = classStudents.map(student => {
    const averages = studentAverages(scoreIndex, student.id);
    return {
      studentId: student.id,
      name: student.name,
      term1: averages.term1 !== null ? round1(averages.term1) : null,
      term2: averages.term2 !== null ? round1(averages.term2) : null,
      average: averages.year !== null ? round1(averages.year) : null
    };
  });

  const getAttendanceBadge = (rate: number) => {
    const variant = { good: 'success', fair: 'warning', low: 'destructive' } as const;
    return <Badge variant={variant[rateLevel(rate)]}>{rate}%</Badge>;
  };

  // Class averages. A student with no data yet is left out instead of counting as 0.
  const meanOf = (values: number[]) =>
    values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const avgAttendance = meanOf(attendanceReport.filter(r => r.totalSessions > 0).map(r => r.attendanceRate));
  const avgMassAttendance = meanOf(massAttendanceReport.filter(r => r.totalMasses > 0).map(r => r.attendanceRate));
  const avgScore = meanOf(scoreReport.flatMap(r => (r.average !== null ? [r.average] : [])));

  const isLoading = classesLoading || studentsLoading;

  return (
    <MainLayout 
      title="Báo cáo" 
      subtitle="Thống kê chuyên cần, điểm danh lễ và điểm số"
    >
      <div className="space-y-6">
        {/* Filters */}
        <Card variant="flat" className="border-border/80 bg-card/80">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="flex flex-col gap-2">
                <label htmlFor="reports-class" className="text-sm font-medium text-foreground">
                  Chi đoàn cần xem
                </label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger id="reports-class" className="w-full sm:w-[260px]">
                    <SelectValue placeholder="Chọn lớp" />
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
              {selectedClass && (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="reports-period" className="text-sm font-medium text-foreground">Thời gian (chuyên cần, dự lễ)</label>
                    <Select value={period} onValueChange={setPeriod}>
                      <SelectTrigger id="reports-period" className="w-full sm:w-[220px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="year">Cả năm</SelectItem>
                        <SelectItem value="term1">Học kỳ 1 ({termRangeLabel(1, activeYear)})</SelectItem>
                        <SelectItem value="term2">Học kỳ 2 ({termRangeLabel(2, activeYear)})</SelectItem>
                        {monthOptions.map(month => (
                          <SelectItem key={month} value={month}>
                            Tháng {Number(month.slice(5))}/{month.slice(0, 4)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <label className="flex h-10 cursor-pointer items-center gap-2 text-sm">
                    <Switch checked={onlyLow} onCheckedChange={setOnlyLow} />
                    Chỉ hiện em dưới 50%
                  </label>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {!selectedClass ? (
          <Card>
            <CardContent className="py-12 text-center">
              <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Chọn lớp để xem báo cáo</p>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="p-6"><ListSkeleton /></div>
        ) : (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <Card variant="elevated">
                <CardContent className="flex items-center gap-4 p-5 sm:p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">TB Chuyên cần</p>
                    <p className="text-2xl font-bold">{avgAttendance === null ? '-' : Math.round(avgAttendance) + '%'}</p>
                  </div>
                </CardContent>
              </Card>
              <Card variant="elevated">
                <CardContent className="flex items-center gap-4 p-5 sm:p-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Church className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">TB Tham dự lễ</p>
                    <p className="text-2xl font-bold">{avgMassAttendance === null ? '-' : Math.round(avgMassAttendance) + '%'}</p>
                  </div>
                </CardContent>
              </Card>
              <Card variant="elevated">
                <CardContent className="flex items-center gap-4 p-5 sm:p-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">ĐTB lớp</p>
                    <p className="text-2xl font-bold">{avgScore === null ? '-' : round1(avgScore)}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Reports Tabs */}
            <Tabs defaultValue="attendance" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3 bg-muted/70 p-1 lg:w-[400px]">
                <TabsTrigger value="attendance">Chuyên cần</TabsTrigger>
                <TabsTrigger value="mass">Tham dự lễ</TabsTrigger>
                <TabsTrigger value="scores">Điểm số</TabsTrigger>
              </TabsList>

              {/* Attendance Report */}
              <TabsContent value="attendance">
                <Card variant="elevated">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Chuyên cần
                    </CardTitle>
                    <CardDescription className="mt-1">Điểm danh giáo lý · {periodLabel}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {attendanceReport.length > 0 ? (
                      <div className="overflow-x-auto">
                        <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px]">STT</TableHead>
                            <TableHead>Họ và tên</TableHead>
                            <TableHead className="text-center">Tổng buổi</TableHead>
                            <TableHead className="text-center">Có mặt</TableHead>
                            <TableHead className="text-center">Vắng</TableHead>
                            <TableHead className="text-center">Có phép</TableHead>
                            <TableHead className="text-center">Tỷ lệ</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lowFirst(attendanceReport).map((row, index) => (
                            <TableRow key={row.studentId}>
                              <TableCell>{index + 1}</TableCell>
                              <TableCell className="font-medium">{row.name}</TableCell>
                              <TableCell className="text-center">{row.totalSessions}</TableCell>
                              <TableCell className="text-center text-success">{row.presentCount}</TableCell>
                              <TableCell className="text-center text-destructive">{row.absentCount}</TableCell>
                              <TableCell className="text-center text-muted-foreground">{row.excusedCount}</TableCell>
                              <TableCell className="text-center">
                                {row.totalSessions > 0 ? getAttendanceBadge(row.attendanceRate) : '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        </Table>
                        {onlyLow && lowFirst(attendanceReport).length === 0 && (
                          <p className="py-6 text-center text-sm text-muted-foreground">Không có em nào dưới 50% trong khoảng thời gian này.</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-8">Chưa có dữ liệu điểm danh</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Mass Attendance Report */}
              <TabsContent value="mass">
                <Card variant="elevated">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Church className="h-5 w-5" />
                      Tham dự Thánh lễ
                    </CardTitle>
                    <CardDescription className="mt-1">Thánh lễ Chúa nhật · {periodLabel}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {massAttendanceReport.length > 0 ? (
                      <div className="overflow-x-auto">
                        <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px]">STT</TableHead>
                            <TableHead>Họ và tên</TableHead>
                            <TableHead className="text-center">Tổng lễ</TableHead>
                            <TableHead className="text-center">Tham dự</TableHead>
                            <TableHead className="text-center">Vắng</TableHead>
                            <TableHead className="text-center">Tỷ lệ</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lowFirst(massAttendanceReport).map((row, index) => (
                            <TableRow key={row.studentId}>
                              <TableCell>{index + 1}</TableCell>
                              <TableCell className="font-medium">{row.name}</TableCell>
                              <TableCell className="text-center">{row.totalMasses}</TableCell>
                              <TableCell className="text-center text-success">{row.attendedCount}</TableCell>
                              <TableCell className="text-center text-destructive">{row.missedCount}</TableCell>
                              <TableCell className="text-center">
                                {row.totalMasses > 0 ? getAttendanceBadge(row.attendanceRate) : '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        </Table>
                        {onlyLow && lowFirst(massAttendanceReport).length === 0 && (
                          <p className="py-6 text-center text-sm text-muted-foreground">Không có em nào dưới 50% trong khoảng thời gian này.</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-8">Chưa có dữ liệu điểm danh lễ</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Score Report */}
              <TabsContent value="scores">
                <Card variant="elevated">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      Điểm số
                    </CardTitle>
                    <CardDescription className="mt-1">Trung bình học kỳ 1, học kỳ 2 và cả năm</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {scoreReport.length > 0 ? (
                      <div className="overflow-x-auto">
                        <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[60px]">STT</TableHead>
                            <TableHead>Họ và tên</TableHead>
                            <TableHead className="text-center">ĐTB học kỳ 1</TableHead>
                            <TableHead className="text-center">ĐTB học kỳ 2</TableHead>
                            <TableHead className="text-center">ĐTB cả năm</TableHead>
                            <TableHead className="text-center">Xếp loại</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {scoreReport.map((row, index) => (
                            <TableRow key={row.studentId}>
                              <TableCell>{index + 1}</TableCell>
                              <TableCell className="font-medium">{row.name}</TableCell>
                              <TableCell className="text-center"><ScoreBadge score={row.term1} /></TableCell>
                              <TableCell className="text-center"><ScoreBadge score={row.term2} /></TableCell>
                              <TableCell className="text-center"><ScoreBadge score={row.average} /></TableCell>
                              <TableCell className="text-center">
                                {row.average !== null ? (
                                  <Badge variant={rankOf(row.average).tone}>{rankOf(row.average).label}</Badge>
                                ) : (
                                  '-'
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        </Table>
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-8">Chưa có dữ liệu điểm số</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </MainLayout>
  );
}
