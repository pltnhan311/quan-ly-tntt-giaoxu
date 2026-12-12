import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAcademicYears, useCreateAcademicYear, useUpdateAcademicYear, useDeleteAcademicYear, useAcademicYearCounts, useSetActiveAcademicYear } from '@/hooks/useAcademicYears';
import { useClasses } from '@/hooks/useClasses';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useBranches, useAssignBranchLeader } from '@/hooks/useBranches';
import { useCatechists } from '@/hooks/useCatechists';
import { Plus, Calendar, Users, GraduationCap, MoreVertical, Pencil, Trash2, Loader2, Database, ChevronDown, ChevronRight, UserCheck } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

const BRANCH_COLORS: Record<string, string> = {
  'Chiên Con': 'bg-pink-100 text-pink-800 border-pink-200',
  'Ấu Nhi': 'bg-green-100 text-green-800 border-green-200',
  'Thiếu Nhi': 'bg-blue-200 text-blue-900 border-blue-300',
  'Nghĩa Sĩ': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Hiệp Sĩ': 'bg-[#f3e5d8] text-[#8b5e3c] border-[#dfc2a5]',
  'Dự Trưởng': 'bg-red-100 text-red-800 border-red-200',
  'Huynh Trưởng': 'bg-red-100 text-red-800 border-yellow-400',
};

const BRANCH_ORDER: Record<string, number> = {
  'Chiên Con': 1,
  'Ấu Nhi': 2,
  'Thiếu Nhi': 3,
  'Nghĩa Sĩ': 4,
  'Hiệp Sĩ': 5,
  'Dự Trưởng': 6,
  'Huynh Trưởng': 7,
};

export default function AcademicYears() {
  const { data: academicYears, isLoading } = useAcademicYears();
  const { data: classes } = useClasses();
  const { data: yearCounts } = useAcademicYearCounts();
  const { data: catechists } = useCatechists();
  const createAcademicYear = useCreateAcademicYear();
  const updateAcademicYear = useUpdateAcademicYear();
  const deleteAcademicYear = useDeleteAcademicYear();
  const assignBranchLeader = useAssignBranchLeader();
  const setActiveYear = useSetActiveAcademicYear();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingYearId, setEditingYearId] = useState<string | null>(null);
  const [yearToActivate, setYearToActivate] = useState<{ id: string; name: string } | null>(null);
  const [yearToDelete, setYearToDelete] = useState<{ id: string; name: string } | null>(null);
  const [expandedYearId, setExpandedYearId] = useState<string | null>(null);
  const [newYear, setNewYear] = useState({
    name: '',
    start_date: '',
    end_date: ''
  });

  // Branches for expanded year
  const { data: expandedBranches } = useBranches(expandedYearId ?? undefined);

  const openCreateDialog = () => {
    setEditingYearId(null);
    setNewYear({ name: '', start_date: '', end_date: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (year: { id: string; name: string; start_date: string; end_date: string }) => {
    setEditingYearId(year.id);
    setNewYear({ name: year.name, start_date: year.start_date, end_date: year.end_date });
    setIsDialogOpen(true);
  };

  const handleSaveYear = () => {
    const name = newYear.name.trim();
    if (!name || !newYear.start_date || !newYear.end_date) {
      toast.error('Vui lòng điền đầy đủ thông tin');
      return;
    }
    if (newYear.end_date <= newYear.start_date) {
      toast.error('Ngày kết thúc phải sau ngày bắt đầu');
      return;
    }
    const duplicate = (academicYears || []).some(
      year => year.id !== editingYearId && year.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      toast.error(`Niên khóa "${name}" đã tồn tại`);
      return;
    }

    const onSuccess = () => {
      setNewYear({ name: '', start_date: '', end_date: '' });
      setEditingYearId(null);
      setIsDialogOpen(false);
    };

    if (editingYearId) {
      updateAcademicYear.mutate({ id: editingYearId, name, start_date: newYear.start_date, end_date: newYear.end_date }, { onSuccess });
    } else {
      createAcademicYear.mutate({
        name,
        start_date: newYear.start_date,
        end_date: newYear.end_date,
        is_active: !academicYears || academicYears.length === 0,
      }, { onSuccess });
    }
  };

  const handleConfirmActivate = () => {
    if (yearToActivate) setActiveYear.mutate(yearToActivate.id);
    setYearToActivate(null);
  };
  const handleDelete = (id: string) => {
    deleteAcademicYear.mutate(id);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getYearStats = (yearId: string) => yearCounts?.get(yearId) ?? { classCount: 0, studentCount: 0 };

  const handleAssignLeader = (branchId: string, catechistId: string | null) => {
    assignBranchLeader.mutate({
      branchId,
      catechistId,
    });
  };

  return (
    <MainLayout 
      title="Quản lý Niên khóa" 
      subtitle="Tạo và quản lý các niên khóa học — Tự động tạo 6 ngành mỗi niên khóa"
    >
      <div className="space-y-8">
        {/* Header Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-muted-foreground">
              Tổng cộng {academicYears?.length || 0} niên khóa
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingYearId(null); }}>
            <DialogTrigger asChild>
              <Button variant="gold" className="h-11" onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Tạo niên khóa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingYearId ? 'Sửa niên khóa' : 'Tạo niên khóa mới'}</DialogTitle>
                <DialogDescription>
                  {editingYearId
                    ? 'Sửa tên và thời gian của niên khóa. Các ngành và chi đoàn không thay đổi.'
                    : 'Nhập thông tin niên khóa mới. Hệ thống sẽ tự động tạo 6 ngành: Chiên Con, Ấu Nhi, Thiếu Nhi, Nghĩa Sĩ, Hiệp Sĩ, Dự Trưởng.'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="yearName">Tên niên khóa</Label>
                  <Input
                    id="yearName"
                    placeholder="VD: 2025-2026"
                    value={newYear.name}
                    onChange={(e) => setNewYear({ ...newYear, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Ngày bắt đầu</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={newYear.start_date}
                      onChange={(e) => setNewYear({ ...newYear, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">Ngày kết thúc</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={newYear.end_date}
                      onChange={(e) => setNewYear({ ...newYear, end_date: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Hủy
                </Button>
                <Button onClick={handleSaveYear} disabled={createAcademicYear.isPending || updateAcademicYear.isPending}>
                  {createAcademicYear.isPending || updateAcademicYear.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    editingYearId ? 'Lưu thay đổi' : 'Tạo niên khóa'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Academic Years Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : academicYears && academicYears.length > 0 ? (
          <div className="space-y-4">
            {academicYears.map((year) => {
              const stats = getYearStats(year.id);
              const isExpanded = expandedYearId === year.id;
              return (
                <Card 
                  key={year.id} 
                  variant={year.is_active ? 'gold' : 'elevated'}
                >
                  <CardHeader className="flex flex-col gap-4 pb-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {year.name}
                        {year.is_active && (
                          <Badge variant="success">Đang hoạt động</Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {formatDate(year.start_date)} - {formatDate(year.end_date)}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedYearId(isExpanded ? null : year.id)}
                        className="h-10 text-muted-foreground"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 mr-1" />
                        ) : (
                          <ChevronRight className="h-4 w-4 mr-1" />
                        )}
                        {isExpanded ? 'Ẩn ngành' : 'Xem ngành'}
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Tùy chọn niên khóa ${year.name}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {!year.is_active && (
                            <DropdownMenuItem onClick={() => setYearToActivate({ id: year.id, name: year.name })}>
                              <Calendar className="mr-2 h-4 w-4" />
                              Kích hoạt
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => openEditDialog(year)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Chỉnh sửa
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => setYearToDelete({ id: year.id, name: year.name })}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Xóa
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <GraduationCap className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-foreground">{stats.classCount}</p>
                          <p className="text-xs text-muted-foreground">Chi đoàn</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                          <Users className="h-5 w-5 text-accent" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-foreground">{stats.studentCount}</p>
                          <p className="text-xs text-muted-foreground">Đoàn viên</p>
                        </div>
                      </div>
                    </div>

                    {/* Branches expanded view */}
                    {isExpanded && (
                      <div className="mt-2 border-t pt-5">
                        <h4 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                          <GraduationCap className="h-4 w-4" />
                          Các ngành trong niên khóa
                        </h4>
                        {expandedBranches ? (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {[...expandedBranches]
                              .sort((a, b) => (BRANCH_ORDER[a.name] ?? Number.MAX_SAFE_INTEGER) - (BRANCH_ORDER[b.name] ?? Number.MAX_SAFE_INTEGER))
                              .map((branch) => {
                              const colorClass = BRANCH_COLORS[branch.name] || 'bg-gray-100 text-gray-800 border-gray-200';
                              const branchClasses = (classes || []).filter(c => c.branch_id === branch.id);
                              const assignedToAnotherBranch = new Set(
                                (expandedBranches || [])
                                  .filter(otherBranch => otherBranch.id !== branch.id && otherBranch.leader_catechist_id)
                                  .map(otherBranch => otherBranch.leader_catechist_id as string)
                              );
                              return (
                                <div
                                  key={branch.id}
                                  className={`rounded-lg border p-3 ${colorClass} space-y-2`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-sm">{branch.name}</span>
                                    <span className="text-xs font-medium">{branchClasses.length} chi đoàn</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <UserCheck className="h-3.5 w-3.5 opacity-70 flex-shrink-0" />
                                    <Select
                                      value={branch.leader_catechist_id || 'none'}
                                      onValueChange={(val) => handleAssignLeader(branch.id, val === 'none' ? null : val)}
                                    >
                                      <SelectTrigger className="h-7 text-xs border-0 bg-white/50 px-2">
                                        <SelectValue placeholder="Chọn trưởng ngành..." />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="none">— Chưa phân công —</SelectItem>
                                        {(catechists || []).filter(cat => !assignedToAnotherBranch.has(cat.id)).map(cat => (
                                          <SelectItem key={cat.id} value={cat.id}>
                                            {cat.name}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex justify-center py-4">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card variant="flat" className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Database className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Chưa có niên khóa nào</h3>
              <p className="text-muted-foreground text-center mb-4">
                Bắt đầu bằng việc tạo niên khóa đầu tiên. Hệ thống sẽ tự động tạo 6 ngành!
              </p>
              <Button variant="gold" onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Tạo niên khóa đầu tiên
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Confirm: switch the active academic year */}
        <AlertDialog open={!!yearToActivate} onOpenChange={(open) => !open && setYearToActivate(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Chuyển sang niên khóa {yearToActivate?.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Niên khóa này sẽ trở thành niên khóa hoạt động. Các trang Chi đoàn, Đoàn viên, Điểm danh, Điểm số
                và Báo cáo sẽ mặc định hiển thị dữ liệu của niên khóa này. Dữ liệu các niên khóa khác không bị mất.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmActivate}>Chuyển niên khóa</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {/* Confirm: delete an academic year */}
        <AlertDialog open={!!yearToDelete} onOpenChange={(open) => !open && setYearToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa niên khóa {yearToDelete?.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Niên khóa sẽ bị xóa vĩnh viễn cùng các ngành và chi đoàn còn trống của nó.
                Niên khóa đã có đoàn viên, điểm danh, điểm số hoặc tài liệu sẽ không xóa được.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (yearToDelete) {
                    handleDelete(yearToDelete.id);
                  }
                  setYearToDelete(null);
                }}
              >
                Xóa niên khóa
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
