import { Link } from 'react-router-dom';
import { BarChart3, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MainLayout } from '@/components/layout/MainLayout';
import { AdminDashboard } from '@/components/dashboard/AdminDashboard';
import { BranchDashboard } from '@/components/dashboard/BranchDashboard';
import { TeacherDashboard } from '@/components/dashboard/TeacherDashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';

export default function Dashboard() {
  const { user } = useAuth();
  const data = useDashboardData();
  const name = user?.user_metadata?.name;
  const greeting = `Xin chào${name ? `, ${name}` : ''}`;

  const summary = (() => {
    if (data.isLoading) return greeting;
    if (data.userRole === 'admin') return `${greeting} · ${data.activeYear?.name || 'Chưa có niên khóa'}`;
    if (data.userRole === 'truong_nganh') return `${greeting} · Trưởng Ngành ${data.myBranch?.name || ''}`.trim();
    return `${greeting} · ${data.classes.length} chi đoàn đang phụ trách`;
  })();

  const action =
    data.userRole === 'admin'
      ? <Button variant="outline" asChild><Link to="/reports"><BarChart3 />Xem báo cáo</Link></Button>
      : <Button asChild><Link to="/attendance"><ClipboardCheck />Điểm danh</Link></Button>;

  return (
    <MainLayout title="Tổng quan" subtitle={summary} actions={action}>
      {data.userRole === 'admin' ? (
        <AdminDashboard data={data} />
      ) : data.userRole === 'truong_nganh' ? (
        <BranchDashboard data={data} />
      ) : (
        <TeacherDashboard data={data} />
      )}
    </MainLayout>
  );
}