import { useQuery } from '@tanstack/react-query';
import { addDays, isWithinInterval, startOfDay } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useClasses } from '@/hooks/useClasses';
import { useCatechists } from '@/hooks/useCatechists';
import { useStaffRoles } from '@/hooks/useStaffRoles';
import { useActiveAcademicYear } from '@/hooks/useAcademicYears';
import { useBranches, useMyBranch } from '@/hooks/useBranches';
import { useParishEvents, ParishEvent } from '@/hooks/useSchedule';
import { branchRank } from '@/lib/branches';

export interface DashboardClass {
  id: string;
  name: string;
  branchId: string | null;
  branchName: string | null;
  studentCount: number;
  catechistNames: string[];
  // Attendance of the latest recorded Sunday. null = the class was not recorded that day.
  attendance: { present: number; recorded: number } | null;
}

export interface DashboardBranch {
  id: string;
  name: string;
  classCount: number;
  studentCount: number;
  attendance: { present: number; recorded: number } | null;
}

function useLatestAttendance() {
  return useQuery({
    queryKey: ['latest-attendance-summary'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_latest_attendance_summary');
      if (error) throw error;
      const rows = data ?? [];
      return {
        date: rows[0]?.attendance_date ?? null,
        byClass: new Map(rows.map(row => [row.class_id, {
          present: Number(row.present_count),
          recorded: Number(row.recorded_count),
        }])),
      };
    },
  });
}

function addAttendance(
  total: { present: number; recorded: number } | null,
  next: { present: number; recorded: number } | null,
) {
  if (!next || next.recorded === 0) return total;
  return { present: (total?.present ?? 0) + next.present, recorded: (total?.recorded ?? 0) + next.recorded };
}

export function useDashboardData() {
  const { user, userRole } = useAuth();
  const { data: activeYear, isLoading: yearLoading } = useActiveAcademicYear();
  const { data: allClasses, isLoading: classesLoading } = useClasses(activeYear?.id);
  const { data: catechists, isLoading: catechistsLoading } = useCatechists();
  const { data: staffRoles, isLoading: rolesLoading } = useStaffRoles();
  const { data: branches, isLoading: branchesLoading } = useBranches(activeYear?.id);
  const { data: myBranch, isLoading: myBranchLoading } = useMyBranch();
  const { data: attendance, isLoading: attendanceLoading } = useLatestAttendance();
  const { data: parishEvents } = useParishEvents();

  const isLoading =
    yearLoading || classesLoading || catechistsLoading || rolesLoading ||
    branchesLoading || myBranchLoading || attendanceLoading;

  const currentCatechist = catechists?.find(c => c.user_id === user?.id);

  const scopedClasses = (() => {
    if (!allClasses) return [];
    if (userRole === 'truong_nganh') {
      return allClasses.filter(c =>
        c.branch_id === myBranch?.id ||
        c.class_catechists?.some(cc => cc.catechists?.id === currentCatechist?.id),
      );
    }
    if (userRole === 'glv') {
      return allClasses.filter(c => c.class_catechists?.some(cc => cc.catechists?.id === currentCatechist?.id));
    }
    return allClasses;
  })();

  const classes: DashboardClass[] = scopedClasses.map(cls => ({
    id: cls.id,
    name: cls.name,
    branchId: cls.branch_id,
    branchName: cls.branches?.name ?? null,
    studentCount: cls.students?.[0]?.count || 0,
    catechistNames: (cls.class_catechists || [])
      .map(cc => cc.catechists?.name)
      .filter((name): name is string => !!name),
    attendance: (() => {
      const row = attendance?.byClass.get(cls.id);
      return row && row.recorded > 0 ? row : null;
    })(),
  }));

  const studentCount = classes.reduce((sum, cls) => sum + cls.studentCount, 0);

  // Admin: every active catechist except admin accounts. Others: catechists of the classes they see.
  const catechistCount = (() => {
    if (userRole === 'admin') {
      return (catechists || []).filter(c => !c.user_id || staffRoles?.get(c.user_id) !== 'admin').length;
    }
    return new Set(scopedClasses.flatMap(cls => (cls.class_catechists || []).map(cc => cc.catechists?.id).filter(Boolean))).size;
  })();

  const branchSummaries: DashboardBranch[] = [...(branches || [])]
    .sort((a, b) => branchRank(a.name) - branchRank(b.name))
    .map(branch => {
      const inBranch = classes.filter(c => c.branchId === branch.id);
      return {
        id: branch.id,
        name: branch.name,
        classCount: inBranch.length,
        studentCount: inBranch.reduce((sum, c) => sum + c.studentCount, 0),
        attendance: inBranch.reduce<{ present: number; recorded: number } | null>(
          (total, c) => addAttendance(total, c.attendance), null),
      };
    });

  const overallAttendance = classes.reduce<{ present: number; recorded: number } | null>(
    (total, c) => addAttendance(total, c.attendance), null);

  const upcomingEvents: ParishEvent[] = (() => {
    const today = startOfDay(new Date());
    const end = addDays(today, 7);
    return (parishEvents || [])
      .filter(event => isWithinInterval(new Date(`${event.event_date}T00:00:00`), { start: today, end }))
      .sort((a, b) => a.event_date.localeCompare(b.event_date) || (a.start_time || '').localeCompare(b.start_time || ''))
      .slice(0, 5);
  })();

  return {
    isLoading,
    userRole,
    activeYear,
    myBranch,
    classes,
    studentCount,
    catechistCount,
    branchSummaries,
    overallAttendance,
    attendanceDate: attendance?.date ?? null,
    upcomingEvents,
  };
}

export type DashboardData = ReturnType<typeof useDashboardData>;