import { Link, useLocation } from 'react-router-dom';
import { GraduationCap, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { navigationGroups } from './navigation';

// The navigation shared by the desktop sidebar and the mobile menu.
export function SidebarBrand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link to="/dashboard" className={cn('flex items-center gap-3', collapsed && 'mx-auto')}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-custom-sm">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="font-heading text-sm font-semibold text-foreground">Giáo Lý</p>
          <p className="text-xs text-muted-foreground">Xóm Chiếu</p>
        </div>
      )}
    </Link>
  );
}

export function SidebarLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const location = useLocation();
  const { hasRole } = useAuth();

  return (
    <nav aria-label="Điều hướng chính" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {navigationGroups.map(group => {
        const items = group.items.filter(item => hasRole(item.roles));
        if (items.length === 0) return null;
        return (
          <div key={group.label} className="space-y-0.5">
            {!collapsed && <p className="px-3 pb-1 text-[11px] font-medium text-muted-foreground">{group.label}</p>}
            {items.map(item => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150',
                    collapsed && 'justify-center px-0',
                    isActive
                      ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                      : 'text-foreground/75 hover:bg-muted hover:text-foreground',
                  )}
                >
                  <item.icon className={cn('h-4 w-4 shrink-0', isActive && 'text-primary')} aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

export function SidebarUser({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { user, signOut, userRole } = useAuth();
  const displayName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Người dùng';
  const roleLabel = userRole === 'admin' ? 'Quản trị viên' : userRole === 'truong_nganh' ? 'Trưởng Ngành' : 'Giáo lý viên';

  return (
    <div className={cn('flex items-center gap-2 border-t border-sidebar-border px-3 py-3', collapsed && 'flex-col')}>
      {user && (
        <Link
          to="/profile"
          onClick={onNavigate}
          title={collapsed ? displayName : undefined}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 transition-colors duration-150 hover:bg-muted"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground" aria-hidden="true">
            {displayName.charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{roleLabel}</p>
            </div>
          )}
        </Link>
      )}
      <button
        type="button"
        onClick={() => { onNavigate?.(); signOut(); }}
        aria-label="Đăng xuất"
        title="Đăng xuất"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}