import { useMemo, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useUsers, useUpdateUserRole, AppRole } from "@/hooks/useUsers";
import { useAuth } from "@/contexts/AuthContext";
import { normalizeForSearch } from "@/lib/search";
import { Loader2, Search, Shield, Users as UsersIcon } from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

const roleLabels: Record<AppRole, string> = {
  admin: "Quản trị viên",
  truong_nganh: "Trưởng Ngành",
  glv: "Giáo lý viên",
};

const roleBadgeVariants: Record<AppRole, "default" | "secondary" | "outline" | "destructive" | "info"> = {
  admin: "default",
  truong_nganh: "info",
  glv: "secondary",
};

const roleOrder: Record<AppRole, number> = {
  admin: 1,
  truong_nganh: 2,
  glv: 3,
};

export default function Users() {
  const { user: currentUser } = useAuth();
  const { data: users, isLoading } = useUsers();
  const updateRole = useUpdateUserRole();

  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingChange, setPendingChange] = useState<{
    userId: string;
    name: string;
    newRole: AppRole;
  } | null>(null);

  const handleConfirmRoleChange = () => {
    if (pendingChange) {
      updateRole.mutate({ userId: pendingChange.userId, newRole: pendingChange.newRole });
      setPendingChange(null);
    }
  };

  const searchable = useMemo(
    () =>
      (users || []).map(user => ({
        user,
        text: normalizeForSearch([user.name, user.email, user.phone].filter(Boolean).join(" ")),
      })),
    [users],
  );

  const filteredAndSortedUsers = useMemo(() => {
    const query = normalizeForSearch(searchQuery);
    return searchable
      .filter(({ user, text }) =>
        (selectedRoleFilter === "all" || user.role === selectedRoleFilter) &&
        (!query || text.includes(query)),
      )
      .map(({ user }) => user)
      .sort((a, b) => {
        const orderA = roleOrder[a.role] || 99;
        const orderB = roleOrder[b.role] || 99;
        if (orderA !== orderB) return orderA - orderB;
        return (a.name || "").localeCompare(b.name || "", "vi");
      });
  }, [searchable, selectedRoleFilter, searchQuery]);

  return (
    <MainLayout title="Người dùng" subtitle="Vai trò của các tài khoản trong hệ thống">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Danh sách người dùng</CardTitle>
                <CardDescription>
                  Xem và thay đổi vai trò. Cho nghỉ hoặc khôi phục tài khoản ở trang Giáo lý viên.
                </CardDescription>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-[240px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên, email, SĐT..."
                    className="pl-9"
                    aria-label="Tìm người dùng"
                  />
                </div>
                <Select value={selectedRoleFilter} onValueChange={setSelectedRoleFilter}>
                  <SelectTrigger className="w-full sm:w-[200px]" aria-label="Lọc theo vai trò">
                    <SelectValue placeholder="Lọc theo vai trò" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả vai trò</SelectItem>
                    <SelectItem value="admin">Quản trị viên</SelectItem>
                    <SelectItem value="truong_nganh">Trưởng Ngành</SelectItem>
                    <SelectItem value="glv">Giáo lý viên</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredAndSortedUsers.length > 0 ? (
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[60px]">STT</TableHead>
                      <TableHead>Tên</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Số điện thoại</TableHead>
                      <TableHead>Vai trò</TableHead>
                      <TableHead>Ngày tạo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAndSortedUsers.map((user, index) => {
                      const isSelf = user.user_id === currentUser?.id;
                      return (
                        <TableRow key={user.id}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell className="font-medium">
                            {user.name}
                            {isSelf && <span className="ml-2 text-xs text-muted-foreground">(bạn)</span>}
                          </TableCell>
                          <TableCell>{user.email || "-"}</TableCell>
                          <TableCell>{user.phone || "-"}</TableCell>
                          <TableCell>
                            {user.role === "truong_nganh" ? (
                              <div className="flex w-[190px] flex-col gap-1">
                                <Badge variant={roleBadgeVariants[user.role]} className="w-fit">
                                  {roleLabels[user.role]}
                                </Badge>
                                <span className="text-[11px] text-muted-foreground">Quản lý từ phân công ngành</span>
                              </div>
                            ) : isSelf ? (
                              <div className="flex w-[190px] flex-col gap-1">
                                <Badge variant={roleBadgeVariants[user.role]} className="w-fit">
                                  {roleLabels[user.role]}
                                </Badge>
                                <span className="text-[11px] text-muted-foreground">Không tự đổi vai trò của mình</span>
                              </div>
                            ) : (
                              <Select
                                value={user.role}
                                onValueChange={(value) =>
                                  setPendingChange({
                                    userId: user.user_id,
                                    name: user.name,
                                    newRole: value as AppRole,
                                  })
                                }
                              >
                                <SelectTrigger className="h-10 w-[160px]" aria-label={`Vai trò của ${user.name}`}>
                                  <SelectValue>
                                    <Badge variant={roleBadgeVariants[user.role]}>
                                      {roleLabels[user.role]}
                                    </Badge>
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">
                                    <div className="flex items-center gap-2">
                                      <Shield className="h-4 w-4" />
                                      {roleLabels.admin}
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="glv">
                                    <div className="flex items-center gap-2">
                                      <UsersIcon className="h-4 w-4" />
                                      {roleLabels.glv}
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          </TableCell>
                          <TableCell>
                            {format(new Date(user.created_at), "dd/MM/yyyy", { locale: vi })}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                {users && users.length > 0
                  ? "Không tìm thấy người dùng nào phù hợp"
                  : "Chưa có người dùng nào trong hệ thống"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={!!pendingChange} onOpenChange={(open) => !open && setPendingChange(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận đổi vai trò</AlertDialogTitle>
            <AlertDialogDescription>
              Đổi vai trò của {pendingChange?.name} thành{" "}
              <strong>{pendingChange ? roleLabels[pendingChange.newRole] : ""}</strong>?
              {pendingChange?.newRole === "admin" &&
                " Quản trị viên có toàn quyền trên hệ thống."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmRoleChange}>Đổi vai trò</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
