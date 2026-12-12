import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ClipboardCheck, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardData } from '@/hooks/useDashboardData';
import { RateBar } from './RateBar';
import { UpcomingEventsCard } from './UpcomingEventsCard';

export function TeacherDashboard({ data }: { data: DashboardData }) {
  const { isLoading, classes, upcomingEvents } = data;
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        {isLoading ? null : classes.length ? (
          classes.map((cls, index) => (
            <Card
              key={cls.id}
              variant="interactive"
              className="animate-fade-in"
              style={{ animationDelay: `${80 + index * 80}ms` }}
              onClick={() => navigate(`/classes/${cls.id}`)}
            >
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
                <div className="min-w-0">
                  <CardTitle className="font-heading text-lg">{cls.name}</CardTitle>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {cls.branchName && <Badge variant="secondary">{cls.branchName}</Badge>}
                  </div>
                </div>
                <Badge variant="gold" className="shrink-0 gap-1.5 px-2.5 py-1 text-sm">
                  <Users className="h-3.5 w-3.5" />
                  <span className="font-bold tabular-nums">{cls.studentCount}</span> đoàn viên
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5 rounded-xl border border-border/80 bg-background/60 px-4 py-3">
                  <p className="text-xs text-muted-foreground">Điểm danh buổi gần nhất</p>
                  <RateBar rate={cls.attendance} />
                </div>
                <div className="flex flex-wrap gap-2" onClick={event => event.stopPropagation()}>
                  <Button asChild>
                    <Link to="/attendance"><ClipboardCheck className="h-4 w-4" />Điểm danh</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to="/scores"><BookOpen className="h-4 w-4" />Nhập điểm</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card variant="elevated">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Bạn chưa được phân công chi đoàn nào. Hãy liên hệ quản trị viên.
            </CardContent>
          </Card>
        )}
      </div>

      <UpcomingEventsCard events={upcomingEvents} delay={160} />
    </div>
  );
}