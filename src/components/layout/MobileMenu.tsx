import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { SidebarBrand, SidebarLinks, SidebarUser } from './SidebarNav';

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  const close = () => onOpenChange(false);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" onOpenAutoFocus={event => event.preventDefault()} className="flex w-72 flex-col gap-0 bg-sidebar p-0 text-sidebar-foreground">
        <SheetHeader className="flex h-16 justify-center px-5">
          <SheetTitle className="text-left">
            <span onClick={close}><SidebarBrand /></span>
          </SheetTitle>
        </SheetHeader>
        <SidebarLinks onNavigate={close} />
        <SidebarUser onNavigate={close} />
      </SheetContent>
    </Sheet>
  );
}