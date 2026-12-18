import { useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { navigationGroups } from './navigation';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  title: string;
}

// Sticky top bar: "Group › Page" path. The page title itself is shown in the content (PageHeader).
export function Header({ title }: HeaderProps) {
  const location = useLocation();
  const group = navigationGroups.find(g =>
    g.items.some(item => location.pathname === item.path || location.pathname.startsWith(item.path + '/')),
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md md:px-6 lg:px-10">
      <SidebarTrigger className="-ml-1 h-9 w-9 text-muted-foreground" aria-label="Thu gọn hoặc mở thanh điều hướng" />
      <span className="h-5 w-px bg-border" aria-hidden="true" />
      <nav aria-label="Đường dẫn" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
        {group && (
          <>
            <span className="hidden truncate sm:inline">{group.label}</span>
            <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden="true" />
          </>
        )}
        <span className="truncate font-medium text-foreground">{title}</span>
      </nav>
      <div className="ml-auto">
        <ThemeToggle />
      </div>
    </header>
  );
}