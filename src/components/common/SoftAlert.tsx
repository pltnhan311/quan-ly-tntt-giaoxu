import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, LucideIcon, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tone, toneClass } from '@/lib/tones';

const defaultIcon: Partial<Record<Tone, LucideIcon>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

export function SoftAlert({ tone = 'info', title, children, icon, className }: {
  tone?: Tone;
  title: string;
  children?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const Icon = icon ?? defaultIcon[tone] ?? Info;
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-lg px-4 py-3', toneClass[tone], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        {children && <div className="opacity-90">{children}</div>}
      </div>
    </div>
  );
}