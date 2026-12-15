import { ReactNode, useLayoutEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { usePageMeta } from './AppShell';

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

// Pages wrap their content in <MainLayout title="..." />. The sidebar and header are rendered
// once by <AppShell />; this tells the shell the title and renders the page header in the content.
export function MainLayout({ children, title, subtitle, actions }: MainLayoutProps) {
  const pageMeta = usePageMeta();

  // Runs before the browser paints, so the header never shows the previous page's title.
  useLayoutEffect(() => {
    pageMeta?.setMeta({ title, subtitle });
  }, [pageMeta, title, subtitle]);

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={subtitle} actions={actions} />
      {children}
    </div>
  );
}