import { createContext, Suspense, useContext, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileMenu } from './MobileMenu';
import { cn } from '@/lib/utils';

interface PageMeta {
  title: string;
  subtitle?: string;
}

interface PageMetaContextValue {
  setMeta: (meta: PageMeta) => void;
}

export const PageMetaContext = createContext<PageMetaContextValue | null>(null);

export function usePageMeta() {
  return useContext(PageMetaContext);
}

// The sidebar, header and mobile menu live here, once, for every signed-in page.
// Pages render inside <Outlet />, so moving between pages only swaps the content area
// and the menu is never torn down and rebuilt.
export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [meta, setMeta] = useState<PageMeta>({ title: '' });

  const contextValue = useMemo(() => ({ setMeta }), []);

  return (
    <PageMetaContext.Provider value={contextValue}>
      <div className="min-h-screen bg-background bg-[radial-gradient(circle_at_top_right,hsl(var(--secondary)/0.45),transparent_28rem)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Bỏ qua đến nội dung chính
        </a>
        <Sidebar collapsed={sidebarCollapsed} onCollapseChange={setSidebarCollapsed} />
        <MobileMenu open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />
        <div className={cn('transition-all duration-300', sidebarCollapsed ? 'md:pl-20' : 'md:pl-64')}>
          <Header title={meta.title} subtitle={meta.subtitle} onMenuClick={() => setMobileMenuOpen(true)} />
          <main id="main-content" className="px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
            <div className="mx-auto w-full max-w-[1600px]">
              <Suspense
                fallback={
                  <div className="flex justify-center py-24">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label="Đang tải" />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </div>
          </main>
        </div>
      </div>
    </PageMetaContext.Provider>
  );
}
