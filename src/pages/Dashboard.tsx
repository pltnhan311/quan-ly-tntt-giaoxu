import { BarChart3, ClipboardCheck } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { BranchDashboard } from '@/components/dashboard/BranchDashboard';
import { DashboardHero } from '@/components/dashboard/DashboardHero';
import { TeacherDashboard } from '@/components/dashboard/TeacherDashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';

export default function Dashboard() {
  const { user } = useAuth();
  const data = useDashboardData();
  const name = user?.user_metadata?.name;
  const greeting = `Xin chào${name ? `, ${name}` : ''}`;
  const summary = (parts: string[]) => (data.isLoading ? '' : parts.join(' · '));

  const hero =
    data.userRole === 'admin'
      ? {
          eyebrow: 'Bảng điều hành',
          title: greeting,
          description: summary([
            data.activeYear?.name || 'Chưa có niên khóa',
            `${data.classes.length} chi đoàn`,
            `${data.studentCount} đoàn viên`,
          ]),
          action: { to: '/reports', label: 'Xem báo cáo', icon: BarChart3 },
        }
      : data.userRole === 'truong_nganh'
      ? {
          eyebrow: data.myBranch ? `Trưởng Ngành ${data.myBranch.name}` : 'Trưởng Ngành',
          title: greeting,
          description: summary([`${data.classes.length} chi đoàn`, `${data.studentCount} đoàn viên`]),
          action: { to: '/attendance', label: 'Điểm danh', icon: ClipboardCheck },
        }
      : {
          eyebrow: 'Giáo lý viên',
          title: greeting,
          description: summary([`${data.classes.length} chi đoàn đang phụ trách`, `${data.studentCount} đoàn viên`]),
          action: { to: '/attendance', label: 'Điểm danh', icon: ClipboardCheck },
        };

  return (
    <MainLayout title="Tổng quan" subtitle="Tình hình hiện tại">
      <div className="space-y-6">
        <DashboardHero {...hero} />
        {data.userRole === 'admin' ? (
          <AdminDashboard data={data} />
        ) : data.userRole === 'truong_nganh' ? (
          <BranchDashboard data={data} />
        ) : (
          <TeacherDashboard data={data} />
        )}
      </div>
    </MainLayout>
  );
}