import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { MainLayout } from '@/components/layout/MainLayout';
import { ListSkeleton } from '@/components/common/ListSkeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCatechists, useCreateCatechist, useUpdateCatechist, useDeleteCatechist, useRestoreCatechist, Catechist } from '@/hooks/useCatechists';
import { useStaffRoles, STAFF_ROLE_LABELS } from '@/hooks/useStaffRoles';
import { normalizeForSearch } from '@/lib/search';
import { Switch } from '@/components/ui/switch';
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
import { supabase } from '@/integrations/supabase/client';
import { ImportCatechistsDialog, CatechistImportData } from '@/components/catechists/ImportCatechistsDialog';
import { Plus, Search, Eye, Pencil, Trash2, Phone, Mail, GraduationCap, Loader2, Database, Upload, Download, UserMinus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { downloadCSV, generateCatechistCSV } from '@/utils/csvUtils';

export default function Catechists() {
  const { userRole } = useAuth();
  const [showInactive, setShowInactive] = useState(false);
  // Assignment filter, matching the stat cards. Admin accounts are not catechists, so they are left out of both groups.
  const [assignFilter, setAssignFilter] = useState<'all' | 'assigned' | 'unassigned'>('all');
  const [catechistToRetire, setCatechistToRetire] = useState<Catechist | null>(null);
  const { data: activeCatechists, isLoading } = useCatechists('active');
  const { data: inactiveCatechists } = useCatechists('inactive');
  const { data: roles } = useStaffRoles();
  // What the table lists. Duplicate checks look at both lists, since a person who left still has an account.
  const catechists = showInactive ? inactiveCatechists : activeCatechists;
  const allCatechists = [...(activeCatechists ?? []), ...(inactiveCatechists ?? [])];
  const queryClient = useQueryClient();
  const createCatechist = useCreateCatechist();
  const updateCatechist = useUpdateCatechist();
  const deleteCatechist = useDeleteCatechist();
  const restoreCatechist = useRestoreCatechist();

  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCatechist, setSelectedCatechist] = useState<Catechist | null>(null);
  const [editingCatechist, setEditingCatechist] = useState<Catechist | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  const [newCatechist, setNewCatechist] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    baptism_name: '',
    address: ''
  });

  // Search ignores accents and also looks at the phone number.
  const searchable = useMemo(
    () =>
      (catechists ?? []).map(catechist => ({
        catechist,
        text: normalizeForSearch([catechist.name, catechist.baptism_name, catechist.email, catechist.phone].filter(Boolean).join(' ')),
      })),
    [catechists]
  );
  const filteredCatechists = useMemo(() => {
    const query = normalizeForSearch(searchQuery);
    const matches = (query ? searchable.filter(item => item.text.includes(query)) : searchable).map(item => item.catechist);
    if (showInactive || assignFilter === 'all') return matches;
    return matches.filter(catechist => {
      if (roles?.get(catechist.user_id) === 'admin') return false;
      const assigned = (catechist.class_catechists?.length ?? 0) > 0;
      return assignFilter === 'assigned' ? assigned : !assigned;
    });
  }, [searchable, searchQuery, showInactive, assignFilter, roles]);

  const handleExportCatechists = () => {
    if (filteredCatechists.length === 0) {
      toast.error('Không có giáo lý viên để xuất');
      return;
    }

    const csvContent = generateCatechistCSV(filteredCatechists.map(catechist => ({
      name: catechist.name,
      baptism_name: catechist.baptism_name,
      email: catechist.email,
      phone: catechist.phone,
      class_names: (catechist.class_catechists || [])
        .map(classCatechist => classCatechist.classes?.name)
        .filter(Boolean)
        .join('; '),
    })));

    downloadCSV(csvContent, 'danh_sach_giao_ly_vien.csv');
    toast.success(`Đã xuất ${filteredCatechists.length} giáo lý viên`);
  };

  const handleCreateCatechist = async () => {
    if (!newCatechist.name || !newCatechist.email || !newCatechist.password) {
      toast.error('Vui lòng nhập đầy đủ thông tin bắt buộc');
      return;
    }

    const normalizedEmail = newCatechist.email.trim().toLowerCase();
    const existingCatechist = allCatechists.find(
      catechist => catechist.email?.trim().toLowerCase() === normalizedEmail,
    );
    if (existingCatechist) {
      toast.error(`Email ${newCatechist.email.trim()} đã tồn tại trong hệ thống`);
      return;
    }

    createCatechist.mutate(newCatechist, {
      onSuccess: () => {
        setIsDialogOpen(false);
        setNewCatechist({
          name: '',
          email: '',
          phone: '',
          password: '',
          baptism_name: '',
          address: ''
        });
      }
    });
  };

  const handleUpdateCatechist = () => {
    if (!editingCatechist) return;

    updateCatechist.mutate({
      user_id: editingCatechist.user_id,
      name: editingCatechist.name,
      phone: editingCatechist.phone,
      baptism_name: editingCatechist.baptism_name,
      address: editingCatechist.address,
    }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        setEditingCatechist(null);
      }
    });
  };

  const handleImportCatechists = async (importData: CatechistImportData[]) => {
    let successCount = 0;
    let errorCount = 0;

    for (const catechist of importData) {
      try {
        const { error } = await supabase.functions.invoke('create-glv-account', {
          body: {
            name: catechist.name,
            email: catechist.email,
            password: '123456',
            phone: catechist.phone || undefined,
            baptism_name: catechist.baptism_name || undefined,
            address: catechist.address || undefined,
          },
        });

        if (error) throw error;

        successCount++;
      } catch (error) {
        console.error(`Error importing catechist ${catechist.email}:`, error);
        errorCount++;
      }
    }

    await queryClient.invalidateQueries({ queryKey: ['catechists'] });
    if (successCount > 0) toast.success(`Đã import thành công ${successCount} giáo lý viên`);
    if (errorCount > 0) toast.error(`${errorCount} giáo lý viên không import được (có thể email đã tồn tại)`);
  };

  // Admins are not counted as catechists. Trưởng ngành are, since they are catechists too.
  const rolesReady = !!roles;
  const isAdminAccount = (catechist: Catechist) => roles?.get(catechist.user_id) === 'admin';
  const countable = (activeCatechists ?? []).filter(catechist => !isAdminAccount(catechist));
  const totalCount = countable.length;
  const assignedCount = countable.filter(c => c.class_catechists && c.class_catechists.length > 0).length;
  const unassignedCount = totalCount - assignedCount;

  return (
    <MainLayout 
      title="Giáo lý viên" 
      subtitle="Danh sách và thông tin GLV"
    >
      <div className="space-y-6">
        {/* Stats: each card also filters the list */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {([
            { key: 'all', label: 'Tổng GLV', value: totalCount },
            { key: 'assigned', label: 'Đang phụ trách lớp', value: assignedCount },
            { key: 'unassigned', label: 'Chưa phân lớp', value: unassignedCount },
          ] as const).map(card => {
            const active = !showInactive && assignFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => { setShowInactive(false); setAssignFilter(card.key); }}
                aria-pressed={active}
                className={cn(
                  'rounded-xl border bg-card text-left shadow-custom-md transition-[box-shadow,border-color] duration-150 hover:shadow-custom-lg',
                  active && 'border-primary/60',
                )}
              >
                <div className="flex items-center gap-4 p-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{card.label}</p>
                    <p className="text-2xl font-bold">{rolesReady ? card.value : '-'}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {/* Filters */}
        <Card variant="flat" className="border-border/80 bg-card/80">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative min-w-0 flex-1 xl:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Tìm kiếm giáo lý viên"
                  placeholder="Tìm theo tên hoặc email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              {!showInactive && (
                <Select value={assignFilter} onValueChange={value => setAssignFilter(value as typeof assignFilter)}>
                  <SelectTrigger className="w-full xl:w-[200px]" aria-label="Lọc theo phân lớp">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả</SelectItem>
                    <SelectItem value="assigned">Đang phụ trách lớp</SelectItem>
                    <SelectItem value="unassigned">Chưa phân lớp</SelectItem>
                  </SelectContent>
                </Select>
              )}
              
              {userRole === 'admin' && (
                <div className="flex flex-wrap gap-2 xl:justify-end">
                  <Button variant="outline"  onClick={handleExportCatechists} disabled={filteredCatechists.length === 0 || showInactive}>
                    <Download className="mr-2 h-4 w-4" />
                    Xuất CSV
                  </Button>
                  <Button variant="outline"  onClick={() => setIsImportDialogOpen(true)}>
                    <Upload className="mr-2 h-4 w-4" />
                    Import từ CSV
                  </Button>
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button  onClick={() => setIsDialogOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Thêm GLV
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Thêm Giáo lý viên mới</DialogTitle>
                      <DialogDescription>
                        Tạo tài khoản và thông tin cho giáo lý viên mới
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label>Họ và tên *</Label>
                        <Input
                          value={newCatechist.name}
                          onChange={(e) => setNewCatechist({ ...newCatechist, name: e.target.value })}
                          placeholder="Nguyễn Văn A"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Email *</Label>
                        <Input
                          type="email"
                          value={newCatechist.email}
                          onChange={(e) => setNewCatechist({ ...newCatechist, email: e.target.value })}
                          placeholder="email@example.com"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Mật khẩu *</Label>
                        <Input
                          type="password"
                          value={newCatechist.password}
                          onChange={(e) => setNewCatechist({ ...newCatechist, password: e.target.value })}
                          placeholder="Ít nhất 6 ký tự"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Tên Thánh</Label>
                        <Input
                          value={newCatechist.baptism_name}
                          onChange={(e) => setNewCatechist({ ...newCatechist, baptism_name: e.target.value })}
                          placeholder="Tên Thánh"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Số điện thoại</Label>
                        <Input
                          value={newCatechist.phone}
                          onChange={(e) => setNewCatechist({ ...newCatechist, phone: e.target.value })}
                          placeholder="0123456789"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Địa chỉ</Label>
                        <Input
                          value={newCatechist.address}
                          onChange={(e) => setNewCatechist({ ...newCatechist, address: e.target.value })}
                          placeholder="Địa chỉ"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Hủy
                      </Button>
                      <Button onClick={handleCreateCatechist} disabled={createCatechist.isPending}>
                        {createCatechist.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Đang tạo...
                          </>
                        ) : (
                          'Tạo tài khoản'
                        )}
                      </Button>
                    </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results count */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {showInactive
              ? 'Có ' + filteredCatechists.length + ' giáo lý viên đã nghỉ'
              : 'Tìm thấy ' + filteredCatechists.length + ' Giáo lý viên'}
          </p>
          {userRole === 'admin' && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={showInactive} onCheckedChange={setShowInactive} />
              Chỉ xem GLV đã nghỉ
            </label>
          )}
        </div>

        {/* Catechists Table */}
        <Card variant="elevated">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6"><ListSkeleton /></div>
            ) : filteredCatechists.length > 0 ? (
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">STT</TableHead>
                    <TableHead>Họ và tên</TableHead>
                    <TableHead>Tên Thánh</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Số điện thoại</TableHead>
                    <TableHead>Lớp phụ trách</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCatechists.map((catechist, index) => (
                    <TableRow key={catechist.id} className={cn(!catechist.is_active && 'opacity-60')}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>
                        <p className="font-medium">{catechist.name}</p>
                        {((roles?.get(catechist.user_id) && roles.get(catechist.user_id) !== 'glv') || !catechist.is_active) && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {roles?.get(catechist.user_id) && roles.get(catechist.user_id) !== 'glv' && (
                              <Badge variant={roles.get(catechist.user_id) === 'admin' ? 'brand' : 'info'}>
                                {STAFF_ROLE_LABELS[roles.get(catechist.user_id)!]}
                              </Badge>
                            )}
                            {!catechist.is_active && <Badge variant="outline">Đã nghỉ</Badge>}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>{catechist.baptism_name || '-'}</TableCell>
                      <TableCell>{catechist.email || '-'}</TableCell>
                      <TableCell>{catechist.phone || '-'}</TableCell>
                      <TableCell>
                        {catechist.class_catechists && catechist.class_catechists.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {catechist.class_catechists.map(cc => (
                              <Badge key={cc.id} variant="secondary">
                                {cc.classes?.name}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <Badge variant="outline">Chưa phân lớp</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            aria-label={`Xem thông tin ${catechist.name}`}
                            onClick={() => {
                              setSelectedCatechist(catechist);
                              setIsDetailOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                           {userRole === 'admin' && !catechist.is_active && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={'Khôi phục ' + catechist.name}
                              title="Khôi phục"
                              onClick={() => restoreCatechist.mutate(catechist.user_id)}
                              disabled={restoreCatechist.isPending}
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                          {userRole === 'admin' && catechist.is_active && (
                            <>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                aria-label={`Chỉnh sửa ${catechist.name}`}
                                onClick={() => {
                                  setEditingCatechist(catechist);
                                  setIsEditDialogOpen(true);
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={'Cho ' + catechist.name + ' nghỉ'}
                                title="Cho nghỉ"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setCatechistToRetire(catechist)}
                              >
                                <UserMinus className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary"><Database className="h-5 w-5" aria-hidden="true" /></div>
                <p className="font-medium text-foreground">
                  {showInactive ? 'Chưa có giáo lý viên nào đã nghỉ' : 'Chưa có giáo lý viên nào'}
                </p>
                {!showInactive && (
                  <p className="text-sm text-muted-foreground">Nhấn "Thêm GLV" để bắt đầu</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirm: let a catechist go */}
        <AlertDialog open={!!catechistToRetire} onOpenChange={(open) => !open && setCatechistToRetire(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cho giáo lý viên nghỉ?</AlertDialogTitle>
              <AlertDialogDescription>
                {catechistToRetire?.name} sẽ bị khóa đăng nhập và không còn hiện trong danh sách hay là người phụ trách lớp.
                Dữ liệu cũ vẫn được giữ, và bạn có thể khôi phục bất cứ lúc nào bằng công tắc "Chỉ xem GLV đã nghỉ".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (catechistToRetire) {
                    deleteCatechist.mutate(catechistToRetire.user_id);
                  }
                  setCatechistToRetire(null);
                }}
              >
                Cho nghỉ
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Edit Catechist Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            {editingCatechist && (
              <>
                <DialogHeader>
                  <DialogTitle>Chỉnh sửa thông tin GLV</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Họ và tên *</Label>
                    <Input
                      value={editingCatechist.name}
                      onChange={(e) => setEditingCatechist({ ...editingCatechist, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tên Thánh</Label>
                    <Input
                      value={editingCatechist.baptism_name || ''}
                      onChange={(e) => setEditingCatechist({ ...editingCatechist, baptism_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={editingCatechist.email || ''}
                      disabled
                    />
                    <p className="text-xs text-muted-foreground">
                      Email là tên đăng nhập nên không sửa được. Nếu nhập sai, hãy cho nghỉ và tạo lại tài khoản.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Số điện thoại</Label>
                    <Input
                      value={editingCatechist.phone || ''}
                      onChange={(e) => setEditingCatechist({ ...editingCatechist, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Địa chỉ</Label>
                    <Input
                      value={editingCatechist.address || ''}
                      onChange={(e) => setEditingCatechist({ ...editingCatechist, address: e.target.value })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    Hủy
                  </Button>
                  <Button onClick={handleUpdateCatechist} disabled={updateCatechist.isPending}>
                    {updateCatechist.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang cập nhật...
                      </>
                    ) : (
                      'Cập nhật'
                    )}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Catechist Detail Dialog */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="sm:max-w-[500px]">
            {selectedCatechist && (
              <>
                <DialogHeader>
                  <DialogTitle>Thông tin Giáo lý viên</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-2xl font-semibold text-secondary-foreground">
                      {selectedCatechist.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold">
                        {selectedCatechist.baptism_name} {selectedCatechist.name}
                      </h3>
                      <Badge variant="brand">{STAFF_ROLE_LABELS[roles?.get(selectedCatechist.user_id) ?? 'glv']}</Badge>
                    </div>
                  </div>

                  <div className="grid gap-4">
                    {selectedCatechist.email && (
                      <div className="flex items-center gap-3 rounded-lg border p-3">
                        <Mail className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Email</p>
                          <p className="font-medium">{selectedCatechist.email}</p>
                        </div>
                      </div>
                    )}
                    {selectedCatechist.phone && (
                      <div className="flex items-center gap-3 rounded-lg border p-3">
                        <Phone className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm text-muted-foreground">Số điện thoại</p>
                          <p className="font-medium">{selectedCatechist.phone}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-3 rounded-lg border p-3">
                      <GraduationCap className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Lớp phụ trách</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedCatechist.class_catechists && selectedCatechist.class_catechists.length > 0 ? (
                            selectedCatechist.class_catechists.map(cc => (
                              <Badge key={cc.id} variant="secondary">
                                {cc.classes?.name}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted-foreground">Chưa phân lớp</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
      <ImportCatechistsDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onImport={handleImportCatechists}
        existingEmails={allCatechists.map(catechist => catechist.email || '')}
      />
    </MainLayout>
  );
}
