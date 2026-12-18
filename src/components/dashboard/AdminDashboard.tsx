import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { AlertTriangle, ChevronRight, ClipboardCheck, GraduationCap, UserCheck, Users } from 'lucide-react';
import { SectionCard } from '@/components/common/SectionCard';
import { StatTile } from '@/components/common/StatTile';
import { Pill } from '@/components/common/Pill';
import { DashboardData } from '@/hooks/useDashboardData';
import { branchColor } from '@/lib/branches';
import { rateLevel, ratePercent } from '@/lib/rate';
import { cn } from '@/lib/utils';
import { RateBar } from './RateBar';
import { UpcomingEventsCard } from './UpcomingEventsCard';

const levelText = { good: 'text-success', fair: 'text-warning-foreground', low: 'text-destructive' } as const;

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
  const dash = (value: number) => (isLoading ? '-' : value);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label="Tổng đoàn viên" value={dash(studentCount)} hint={activeYear?.name || 'Chưa có niên khóa'} icon={Users} />
        <StatTile label="Chi đoàn" value={dash(classes.length)} hint="Trong niên khóa hiện tại" icon={GraduationCap} />
        <StatTile label="Giáo lý viên" value={dash(catechistCount)} hint="Không tính quản trị viên" icon={UserCheck} />
        <StatTile
          label="Cần chú ý"
          value={dash(attention.length)}
          hint={attention.length ? 'Chi đoàn thiếu GLV hoặc đoàn viên' : 'Mọi chi đoàn đã đủ'}
          icon={AlertTriangle}
          tone={attention.length ? 'alert' : 'default'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SectionCard
          icon={ClipboardCheck}
          title="Điểm danh gần nhất"
          description={attendanceDate
            ? format(new Date(`${attendanceDate}T00:00:00`), 'EEEE, dd/MM/yyyy', { locale: vi })
            : 'Chưa có buổi điểm danh nào'}
        >
          <div className="mb-4 flex items-baseline gap-3">
            <p className={cn('font-heading text-4xl font-semibold tabular-nums', overallPercent === null ? 'text-muted-foreground' : levelText[rateLevel(overallPercent)])}>
              {overallPercent === null ? '-' : `${overallPercent}%`}
            </p>
            <p className="text-sm text-muted-foreground">
              {overallAttendance ? `${overallAttendance.present}/${overallAttendance.recorded} đoàn viên có mặt` : 'Toàn xứ đoàn'}
            </p>
          </div>
          <div className="divide-y">
            {branchSummaries.map(branch => (
              <div key={branch.id} className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-3 last:pb-0 sm:grid-cols-[120px_minmax(0,1fr)_150px]">
                <span className={cn('w-fit rounded-full border px-2.5 py-0.5 text-xs font-medium', branchColor(branch.name))}>{branch.name}</span>
                <RateBar rate={branch.attendance} />
                <p className="col-span-2 text-xs text-muted-foreground sm:col-span-1 sm:text-right">
                  {branch.studentCount} đoàn viên · {branch.classCount} chi đoàn
                </p>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="space-y-6">
          {attention.length > 0 && (
            <SectionCard icon={AlertTriangle} title="Cần chú ý" description="Chi đoàn còn thiếu thông tin">
              <div className="-mx-2 divide-y">
                {attention.slice(0, 6).map(({ cls, reasons }) => (
                  <Link
                    key={cls.id}
                    to={`/classes/${cls.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors duration-150 hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{cls.name}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {reasons.map(reason => <Pill key={reason} tone="warning">{reason}</Pill>)}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </SectionCard>
          )}
          <UpcomingEventsCard events={upcomingEvents} />
        </div>
      </div>
    </>
  );
}