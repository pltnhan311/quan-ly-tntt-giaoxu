import { Link } from 'react-router-dom';
import { ChevronRight, GraduationCap, Layers, UserCheck, Users } from 'lucide-react';
import { SectionCard } from '@/components/common/SectionCard';
import { StatTile } from '@/components/common/StatTile';
import { EmptyState } from '@/components/common/EmptyState';
import { DashboardData } from '@/hooks/useDashboardData';
import { RateBar } from './RateBar';
import { UpcomingEventsCard } from './UpcomingEventsCard';

export function BranchDashboard({ data }: { data: DashboardData }) {
  const { isLoading, classes, studentCount, catechistCount, upcomingEvents, myBranch } = data;
  const dash = (value: number) => (isLoading ? '-' : value);

  return (
    <>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatTile label="Đoàn viên trong ngành" value={dash(studentCount)} hint={myBranch ? `Ngành ${myBranch.name}` : undefined} icon={Users} />
        <StatTile label="Chi đoàn trong ngành" value={dash(classes.length)} hint="Đang hoạt động" icon={GraduationCap} />
        <StatTile label="Giáo lý viên trong ngành" value={dash(catechistCount)} hint="Cùng phụ trách" icon={UserCheck} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SectionCard icon={Layers} title="Chi đoàn trong ngành" description="Số đoàn viên và điểm danh buổi gần nhất">
          {classes.length ? (
            <div className="-mx-2 divide-y">
              {classes.map(cls => (
                <Link
                  key={cls.id}
                  to={`/classes/${cls.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-lg px-2 py-3 transition-colors duration-150 hover:bg-muted/50 sm:grid-cols-[minmax(0,1.2fr)_80px_minmax(0,1fr)_16px]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{cls.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {cls.catechistNames.map(name => name.split(' ').pop()).join(', ') || 'Chưa gán GLV'}
                    </p>
                  </div>
                  <p className="text-right text-sm tabular-nums text-muted-foreground sm:text-left">{cls.studentCount} đv</p>
                  <RateBar rate={cls.attendance} className="col-span-2 sm:col-span-1" />
                  <ChevronRight className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon={Layers} title="Ngành chưa có chi đoàn" description="Quản trị viên tạo chi đoàn và gán vào ngành của bạn." />
          )}
        </SectionCard>

        <UpcomingEventsCard events={upcomingEvents} />
      </div>
    </>
  );
}