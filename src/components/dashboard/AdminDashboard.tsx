import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { AlertTriangle, ChevronRight, ClipboardCheck, GraduationCap, Layers, UserCheck, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DashboardData } from '@/hooks/useDashboardData';
import { rateLevel, ratePercent } from '@/lib/rate';
import { cn } from '@/lib/utils';
import { CardHeading } from './CardHeading';
import { RateBar } from './RateBar';
import { StatCard } from './StatCard';
import { UpcomingEventsCard } from './UpcomingEventsCard';

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export function AdminDashboard({ data }: { data: DashboardData }) {
  const { isLoading, classes, studentCount, catechistCount, branchSummaries, overallAttendance, attendanceDate, upcomingEvents, activeYear } = data;
  const attention = classes
    .map(cls => ({
      cls,
      reasons: [
        cls.catechistNames.length === 0 ? 'Chưa có giáo lý viên' : null,
        cls.studentCount === 0 ? 'Chưa có đoàn viên' : null,
      ].filter((reason): reason is string => !!reason),
    }))
    .filter(item => item.reasons.length > 0);
  const overallPercent = ratePercent(overallAttendance);
  const overallTone = overallPercent === null ? 'text-muted-foreground' : { good: 'text-success', fair: 'text-warning', low: 'text-destructive' }[rateLevel(overallPercent)];
  const dash = (value: number) => (isLoading ? '-' : value);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 animate-fade-in sm:grid-cols-2 xl:grid-cols-4" style={delay(80)}>
        <StatCard title="Tổng đoàn viên" value={dash(studentCount)} subtitle={activeYear?.name || 'Chưa có niên khóa'} icon={Users} />
        <StatCard title="Chi đoàn" value={dash(classes.length)} subtitle="Đang hoạt động" icon={GraduationCap} variant="gold" />
        <StatCard title="Giáo lý viên" value={dash(catechistCount)} subtitle="Không tính quản trị viên" icon={UserCheck} />
        <StatCard
          title="Cần chú ý"
          value={dash(attention.length)}
          subtitle={attention.length ? 'Chi đoàn thiếu GLV hoặc đoàn viên' : 'Mọi chi đoàn đã đủ'}
          icon={attention.length ? AlertTriangle : Layers}
          variant="primary"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card variant="gold" className="animate-fade-in" style={delay(160)}>
          <CardHeader>
            <CardHeading
              icon={ClipboardCheck}
              gold
              title="Điểm danh gần nhất"
              description={attendanceDate
                ? format(new Date(`${attendanceDate}T00:00:00`), 'EEEE, dd/MM/yyyy', { locale: vi })
                : 'Chưa có buổi điểm danh nào'}
            />
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-baseline gap-3">
              <p className={cn('font-heading text-4xl font-bold tabular-nums', overallTone)}>{overallPercent === null ? '-' : `${overallPercent}%`}</p>
              <p className="text-sm text-muted-foreground">
                {overallAttendance ? `${overallAttendance.present}/${overallAttendance.recorded} đoàn viên có mặt` : 'Toàn xứ đoàn'}
              </p>
            </div>
            <div className="space-y-2">
              {branchSummaries.map(branch => (
                <div
                  key={branch.id}
                  className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 rounded-xl border border-border/80 bg-background/70 px-4 py-3 sm:grid-cols-[120px_minmax(0,1fr)_150px]"
                >
                  <p className="truncate text-sm font-semibold">{branch.name}</p>
                  <RateBar rate={branch.attendance} />
                  <p className="col-span-2 text-xs text-muted-foreground sm:col-span-1 sm:text-right">
                    {branch.studentCount} đoàn viên · {branch.classCount} chi đoàn
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {attention.length > 0 && (
            <Card variant="elevated" className="animate-fade-in" style={delay(240)}>
              <CardHeader>
                <CardHeading icon={AlertTriangle} title="Cần chú ý" description="Chi đoàn còn thiếu thông tin" />
              </CardHeader>
              <CardContent className="space-y-2">
                {attention.slice(0, 6).map(({ cls, reasons }) => (
                  <Link
                    key={cls.id}
                    to={`/classes/${cls.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3 py-2.5 transition-shadow hover:shadow-custom-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{cls.name}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {reasons.map(reason => <Badge key={reason} variant="warning" className="text-[10px]">{reason}</Badge>)}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
          <UpcomingEventsCard events={upcomingEvents} delay={320} />
        </div>
      </div>
    </>
  );
}