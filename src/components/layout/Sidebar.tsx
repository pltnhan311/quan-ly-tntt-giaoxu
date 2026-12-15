import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SidebarBrand, SidebarLinks, SidebarUser } from './SidebarNav';

export interface SidebarProps {
  collapsed: boolean;
  onCollapseChange: (collapsed: boolean) => void;
}

export function Sidebar({ collapsed, onCollapseChange }: SidebarProps) {
  return (
    <aside
      aria-label="Thanh điều hướng chính"
      className={cn(
        'fixed left-0 top-0 z-40 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex',
        collapsed ? 'w-20' : 'w-60',
      )}
    >
      <div className={cn('flex h-16 shrink-0 items-center px-4', collapsed && 'px-0')}>
        <SidebarBrand collapsed={collapsed} />
      </div>
      <SidebarLinks collapsed={collapsed} />
      <SidebarUser collapsed={collapsed} />
      <button
        type="button"
        aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
        onClick={() => onCollapseChange(!collapsed)}
        className="absolute -right-3 top-[52px] flex h-6 w-6 items-center justify-center rounded-full border border-sidebar-border bg-card text-muted-foreground shadow-custom-sm transition-colors duration-150 hover:text-foreground"
      >
        {collapsed ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
    </aside>
  );
}