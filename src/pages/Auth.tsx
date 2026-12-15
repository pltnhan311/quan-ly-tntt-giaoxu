import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Eye, EyeOff, KeyRound, Loader2, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SoftAlert } from '@/components/common/SoftAlert';
import { supabase } from '@/integrations/supabase/client';

// Supabase sign-in errors in plain Vietnamese. Anything unknown gets a generic message.
function loginErrorMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
  if (text.includes('banned')) return 'Tài khoản này đã được cho nghỉ. Hãy liên hệ quản trị viên nếu cần mở lại.';
  if (text.includes('email not confirmed')) return 'Tài khoản chưa được kích hoạt. Hãy liên hệ quản trị viên.';
  if (text.includes('failed to fetch') || text.includes('network')) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  if (text.includes('rate limit') || text.includes('too many')) return 'Bạn thử quá nhiều lần. Đợi vài phút rồi thử lại.';
  return 'Không đăng nhập được. Hãy thử lại sau ít phút.';
}

function Brand() {
  return (
    <div className="flex items-center gap-4">
      <img
        src="/logo-xu-doan.png"
        alt="Huy hiệu Xứ đoàn Anrê Phú Yên, Giáo xứ Xóm Chiếu"
        width={96}
        height={96}
        className="h-24 w-24 shrink-0 drop-shadow-[0_6px_10px_rgba(60,40,20,0.18)]"
      />
      <div className="flex flex-col justify-center">
        <p className="font-heading text-[23px] font-semibold leading-tight text-foreground">Giáo Lý Xóm Chiếu</p>
        <p className="mt-1 text-[15px] leading-snug text-muted-foreground">Đoàn Thiếu Nhi Thánh Thể</p>
      </div>
    </div>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading, userRole } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && !authLoading && userRole) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, authLoading, userRole, navigate]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (signInError) setError(loginErrorMessage(signInError.message));
    } catch (caught) {
      setError(loginErrorMessage(caught instanceof Error ? caught.message : String(caught)));
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Đang tải" />
      </div>
    );
  }

  return (
    <main className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Photo: a rounded frame on desktop, a short strip on phones */}
      <section aria-label="Giáo xứ Xóm Chiếu" className="p-3 lg:p-5">
        <div className="relative h-40 overflow-hidden rounded-xl sm:h-52 lg:h-full lg:min-h-[calc(100dvh-2.5rem)] lg:rounded-2xl">
          <img
            src="/church-xom-chieu.webp"
            alt="Mặt tiền nhà thờ Xóm Chiếu"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Dark at the bottom (about 80%), fading out at 60% of the height; sky and towers stay bright. */}
          <div className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-black/80 via-black/45 to-transparent" aria-hidden="true" />
          {/* On desktop the caption sits about 90px higher, above the taxi and motorbike at the bottom. */}
          <div className="absolute inset-x-0 bottom-0 p-5 text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.55)] lg:px-10 lg:pb-[120px]">
            <p className="font-heading text-lg font-bold leading-tight lg:text-[38px]">Giáo xứ Xóm Chiếu</p>
            <p className="mt-1 text-sm italic lg:mt-3 lg:text-[23px] lg:leading-snug">“Hãy để trẻ em đến với Thầy”</p>
            <p className="mt-0.5 text-xs not-italic text-white/70 lg:mt-2 lg:text-sm">Mc 10,14</p>
          </div>
        </div>
      </section>

      {/* Form */}
      <section aria-label="Đăng nhập hệ thống" className="flex items-center justify-center px-6 pb-10 pt-6 sm:px-10 lg:min-h-dvh lg:py-5">
        <div className="page-enter w-full max-w-sm">
          <Brand />

          <div className="mt-8">
            <h1 className="font-heading text-[26px] font-semibold tracking-tight text-foreground">Đăng nhập</h1>
            <p className="mt-1 text-[15px] text-muted-foreground">Dùng tài khoản do quản trị viên cấp cho bạn.</p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-[15px]">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="ten@example.com"
                  value={loginEmail}
                  onChange={event => { setLoginEmail(event.target.value); setError(null); }}
                  className="h-[52px] pl-10 text-[15px] md:text-[15px]"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-[15px]">Mật khẩu</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  value={loginPassword}
                  onChange={event => { setLoginPassword(event.target.value); setError(null); }}
                  className="h-[52px] px-10 text-[15px] md:text-[15px]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <SoftAlert tone="danger" title={error} />}

            <Button type="submit" className="h-[52px] w-full text-[15px]" disabled={isLoading}>
              {isLoading && <Loader2 className="animate-spin" />}
              {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Quên mật khẩu? Liên hệ quản trị viên để được cấp lại.
            </p>
          </form>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t pt-5 text-xs text-muted-foreground">
            <Link to="/install" className="inline-flex items-center gap-1.5 font-medium text-link hover:underline">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Cài ứng dụng lên điện thoại
            </Link>
            <span>© 2026 Giáo xứ Xóm Chiếu</span>
          </div>
        </div>
      </section>
    </main>
  );
}
