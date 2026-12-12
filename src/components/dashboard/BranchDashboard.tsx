import { Link } from 'react-router-dom';
import { ChevronRight, GraduationCap, Layers, UserCheck, Users } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DashboardData } from '@/hooks/useDashboardData';
import { CardHeading } from './CardHeading';
import { RateBar } from './RateBar';
import { StatCard } from './StatCard';
import { UpcomingEventsCard } from './UpcomingEventsCard';

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export function BranchDashboard({ data }: { data: DashboardData }) {
  const { isLoading, classes, studentCount, catechistCount, upcomingEvents, myBranch } = data;
  const dash = (value: number) => (isLoading ? '-' : value);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 animate-fade-in sm:grid-cols-3" style={delay(80)}>
        <StatCard title="Đoàn viên trong ngành" value={dash(studentCount)} subtitle={myBranch ? `Ngành ${myBranch.name}` : undefined} icon={Users} />
        <StatCard title="Chi đoàn trong ngành" value={dash(classes.length)} subtitle="Đang hoạt động" icon={GraduationCap} variant="gold" />
        <StatCard title="GLV trong ngành" value={dash(catechistCount)} subtitle="Cùng phụ trách" icon={UserCheck} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card variant="elevated" className="animate-fade-in" style={delay(160)}>
          <CardHeader>
            <CardHeading icon={Layers} title="Chi đoàn trong ngành" description="Số đoàn viên và điểm danh buổi gần nhất" />
          </CardHeader>
          <CardContent>
            {classes.length ? (
              <div className="space-y-2">
                {classes.map(cls => (
                  <Link
                    key={cls.id}
                    to={`/classes/${cls.id}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl border border-border/80 bg-background/60 px-4 py-3 transition-shadow hover:shadow-custom-sm sm:grid-cols-[minmax(0,1.2fr)_80px_minmax(0,1fr)_16px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{cls.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {cls.catechistNames.map(name => name.split(' ').pop()).join(', ') || 'Chưa gán GLV'}
                      </p>
                    </div>
                    <p className="text-right text-sm font-medium tabular-nums sm:text-left">{cls.studentCount} đv</p>
                    <RateBar rate={cls.attendance} className="col-span-2 sm:col-span-1" />
                    <ChevronRight className="hidden h-4 w-4 text-muted-foreground sm:block" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Ngành của bạn chưa có chi đoàn nào.</p>
            )}
          </CardContent>
        </Card>

        <UpcomingEventsCard events={upcomingEvents} delay={240} />
      </div>
    </>
  );
}