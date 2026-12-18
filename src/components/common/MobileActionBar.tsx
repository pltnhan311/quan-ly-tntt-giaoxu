import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

// Phone only: the Save / Cancel buttons stay at the bottom of the screen while a list is being edited,
// so nobody scrolls back up after the 25th row. The spacer keeps the last row clear of the bar.
// The bar is portalled to <body>: the page's entrance animation sets a transform, which would
// otherwise pin a fixed element to the page instead of the screen.
export function MobileActionBar({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="h-20" aria-hidden="true" />
      {createPortal(
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-custom-lg backdrop-blur-md">
          <div className="flex items-center gap-3">{children}</div>
        </div>,
        document.body,
      )}
    </>
  );
}
