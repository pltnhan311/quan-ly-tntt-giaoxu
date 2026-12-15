import { useLocation } from 'react-router-dom';
import { ChevronRight, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { navigationGroups } from './navigation';

interface HeaderProps {
  title: string;
  onMenuClick?: () => void;
}

// Sticky top bar: "Group › Page" path. The page title itself is shown in the content (PageHeader).
export function Header({ title, onMenuClick }: HeaderProps) {
  const location = useLocation();
  const group = navigationGroups.find(g =>
    g.items.some(item => location.pathname === item.path || location.pathname.startsWith(item.path + '/')),
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md md:px-6 lg:px-10">
      <Button variant="ghost" size="icon" aria-label="Mở menu điều hướng" className="md:hidden" onClick={onMenuClick}>
        <Menu className="h-5 w-5" />
      </Button>
      <nav aria-label="Đường dẫn" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
        {group && (
          <>
            <span className="hidden truncate sm:inline">{group.label}</span>
            <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden="true" />
          </>
        )}
        <span className="truncate font-medium text-foreground">{title}</span>
      </nav>
    </header>
  );
}