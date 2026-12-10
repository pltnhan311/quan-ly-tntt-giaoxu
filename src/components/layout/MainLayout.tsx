import { ReactNode, useLayoutEffect } from 'react';
import { usePageMeta } from './AppShell';

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

// Pages still wrap their content in <MainLayout title="..." />. The sidebar and header
// are rendered once by <AppShell />, so this only tells the shell which title to show.
export function MainLayout({ children, title, subtitle }: MainLayoutProps) {
  const pageMeta = usePageMeta();

  // Runs before the browser paints, so the header never shows the previous page's title.
  useLayoutEffect(() => {
    pageMeta?.setMeta({ title, subtitle });
  }, [pageMeta, title, subtitle]);

  return <>{children}</>;
}
