import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ClipboardCheck, GraduationCap, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { IconTile } from '@/components/common/IconTile';
import { DashboardData } from '@/hooks/useDashboardData';
import { branchColor } from '@/lib/branches';
import { cn } from '@/lib/utils';
import { RateBar } from './RateBar';
import { UpcomingEventsCard } from './UpcomingEventsCard';

export function TeacherDashboard({ data }: { data: DashboardData }) {
  const { isLoading, classes, upcomingEvents } = data;
  const navigate = useNavigate();

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        {isLoading ? null : classes.length ? (
          classes.map(cls => (
            <Card key={cls.id} variant="interactive" onClick={() => navigate(`/classes/${cls.id}`)}>
              <CardContent className="space-y-5 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <IconTile icon={GraduationCap} />
                    <div className="min-w-0">
                      <p className="truncate font-heading text-base font-semibold">{cls.name}</p>
                      {cls.branchName && (
                        <span className={cn('mt-1 inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium', branchColor(cls.branchName))}>
                          {cls.branchName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span className="font-semibold tabular-nums text-foreground">{cls.studentCount}</span> đoàn viên
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">Điểm danh buổi gần nhất</p>
                  <RateBar rate={cls.attendance} />
                </div>
                <div className="flex flex-wrap gap-2" onClick={event => event.stopPropagation()}>
                  <Button asChild>
                    <Link to="/attendance"><ClipboardCheck />Điểm danh</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to="/scores"><BookOpen />Nhập điểm</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card variant="elevated">
            <CardContent className="p-6">
              <EmptyState icon={GraduationCap} title="Bạn chưa được phân công chi đoàn" description="Hãy liên hệ quản trị viên để được gán vào chi đoàn." />
            </CardContent>
          </Card>
        )}
      </div>

      <UpcomingEventsCard events={upcomingEvents} />
    </div>
  );
}