import { useEffect, useState } from 'react';
import { Loader2, Mail, School, ShieldCheck } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useMyProfile, useUpdateMyProfile } from '@/hooks/useMyProfile';
import { useMyBranch } from '@/hooks/useBranches';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Quản trị viên',
  truong_nganh: 'Trưởng Ngành',
  glv: 'Giáo lý viên',
};

const PHONE_PATTERN = /^[0-9+\s().-]{6,20}$/;

export default function Profile() {
  const { user, userRole } = useAuth();
  const { data: profile, isLoading } = useMyProfile(user?.id);
  const { data: ledBranch } = useMyBranch();
  const updateProfile = useUpdateMyProfile(user?.id);

  const [form, setForm] = useState({ name: '', phone: '', address: '', baptism_name: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!profile) return;
    setForm({
      name: profile.name ?? '',
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      baptism_name: profile.baptism_name ?? '',
    });
  }, [profile]);

  const setField = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();
    const phone = form.phone.trim();
    const address = form.address.trim();
    const baptismName = form.baptism_name.trim();

    const nextErrors: Record<string, string> = {};
    if (!name) nextErrors.name = 'Vui lòng nhập họ và tên';
    else if (name.length > 200) nextErrors.name = 'Họ và tên tối đa 200 ký tự';
    if (phone && !PHONE_PATTERN.test(phone)) nextErrors.phone = 'Số điện thoại không hợp lệ';
    if (address.length > 500) nextErrors.address = 'Địa chỉ tối đa 500 ký tự';
    if (baptismName.length > 100) nextErrors.baptism_name = 'Tên thánh tối đa 100 ký tự';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    updateProfile.mutate({
      name,
      phone: phone || null,
      address: address || null,
      baptism_name: baptismName || null,
    });
  };

  return (
    <MainLayout title="Hồ sơ của tôi" subtitle="Xem và cập nhật thông tin cá nhân">
      <div className="max-w-3xl space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Đang tải" />
          </div>
        ) : !profile ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Tài khoản này chưa có hồ sơ giáo lý viên. Vui lòng liên hệ quản trị viên.
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Thông tin tài khoản</CardTitle>
                <CardDescription>Các thông tin này do quản trị viên quản lý.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span className="text-muted-foreground">Email đăng nhập</span>
                  <span className="font-medium">{profile.email || user?.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span className="text-muted-foreground">Vai trò</span>
                  <Badge variant="secondary">{(userRole && ROLE_LABELS[userRole]) || 'Chưa có vai trò'}</Badge>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <School className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span className="text-muted-foreground">Phân công</span>
                  <div className="space-y-1">
                    {profile.classes.length > 0 ? (
                      profile.classes.map((assignedClass) => (
                        <p key={assignedClass.id} className="font-medium">
                          {assignedClass.name}
                          {assignedClass.branchName && (
                            <span className="font-normal text-muted-foreground"> · {assignedClass.branchName}</span>
                          )}
                        </p>
                      ))
                    ) : (
                      <p className="text-muted-foreground">Chưa được phân công lớp</p>
                    )}
                    {ledBranch?.name && (
                      <p className="text-muted-foreground">Phụ trách ngành: <span className="font-medium text-foreground">{ledBranch.name}</span></p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Thông tin cá nhân</CardTitle>
                <CardDescription>Bạn có thể tự cập nhật các thông tin dưới đây.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor="profile-name">Họ và tên</Label>
                    <Input id="profile-name" value={form.name} onChange={setField('name')} maxLength={200} required aria-invalid={!!errors.name} />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-baptism">Tên thánh</Label>
                    <Input id="profile-baptism" value={form.baptism_name} onChange={setField('baptism_name')} maxLength={100} aria-invalid={!!errors.baptism_name} />
                    {errors.baptism_name && <p className="text-sm text-destructive">{errors.baptism_name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-phone">Số điện thoại</Label>
                    <Input id="profile-phone" type="tel" inputMode="tel" value={form.phone} onChange={setField('phone')} maxLength={20} placeholder="0901234567" aria-invalid={!!errors.phone} />
                    {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-address">Địa chỉ</Label>
                    <Input id="profile-address" value={form.address} onChange={setField('address')} maxLength={500} aria-invalid={!!errors.address} />
                    {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={updateProfile.isPending}>
                      {updateProfile.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                      Lưu thay đổi
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </MainLayout>
  );
}
