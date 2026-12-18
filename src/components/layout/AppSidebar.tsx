import { Link, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { navigationGroups } from './navigation';

// Sidebar built on the shadcn/ui Sidebar component (trial on branch try-shadcn-sidebar).
// Collapses to icons with tooltips on desktop (Ctrl/Cmd + B), opens as a sheet on phones.
export function AppSidebar() {
  const location = useLocation();
  const { user, signOut, hasRole, userRole } = useAuth();
  const { isMobile, setOpenMobile } = useSidebar();
  const displayName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Người dùng';
  const roleLabel = userRole === 'admin' ? 'Quản trị viên' : userRole === 'truong_nganh' ? 'Trưởng Ngành' : 'Giáo lý viên';
  const closeOnMobile = () => { if (isMobile) setOpenMobile(false); };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Giáo Lý Xóm Chiếu" className="hover:bg-muted">
              <Link to="/dashboard" onClick={closeOnMobile}>
                <img
                  src="/logo-xu-doan.png"
                  alt="Huy hiệu Xứ đoàn Anrê Phú Yên"
                  width={32}
                  height={32}
                  className="h-8 w-8 shrink-0"
                />
                <div className="grid leading-tight">
                  <span className="truncate font-heading text-sm font-semibold">Giáo Lý</span>
                  <span className="truncate text-xs text-muted-foreground">Xóm Chiếu</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navigationGroups.map(group => {
          const items = group.items.filter(item => hasRole(item.roles));
          if (items.length === 0) return null;
          return (
            <SidebarGroup key={group.label} className="py-1">
              <SidebarGroupLabel className="text-xs text-muted-foreground">{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map(item => {
                    const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.label}
                          className="h-9 text-foreground/75 hover:bg-muted hover:text-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold data-[active=true]:text-sidebar-accent-foreground [&[data-active=true]>svg]:text-primary"
                        >
                          <Link to={item.path} onClick={closeOnMobile} aria-current={isActive ? 'page' : undefined}>
                            <item.icon aria-hidden="true" />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip={`${displayName} · ${roleLabel}`} className="hover:bg-muted">
              <Link to="/profile" onClick={closeOnMobile}>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground" aria-hidden="true">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="grid leading-tight">
                  <span className="truncate text-sm font-medium">{displayName}</span>
                  <span className="truncate text-xs text-muted-foreground">{roleLabel}</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Đăng xuất"
              onClick={() => { closeOnMobile(); signOut(); }}
              className="text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut aria-hidden="true" />
              <span>Đăng xuất</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}