import { Link } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DashboardHeroProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: { to: string; label: string; icon: LucideIcon };
}

// Same navy hero banner as the rest of the app (gradient-hero), kept slim.
export function DashboardHero({ eyebrow, title, description, action }: DashboardHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl gradient-hero px-6 py-6 text-[hsl(var(--hero-foreground))] shadow-custom-lg animate-fade-in sm:px-8 sm:py-7">
      <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border-[24px] border-gold/15" aria-hidden="true" />
      <div className="absolute -bottom-28 right-24 h-48 w-48 rounded-full bg-accent/10 blur-2xl" aria-hidden="true" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
          <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
          {description && (
            <p className="mt-2 text-sm leading-6 text-[hsl(var(--hero-foreground)/0.82)]">{description}</p>
          )}
        </div>
        {action && (
          <Button variant="gold" className="w-fit shrink-0 shadow-gold" asChild>
            <Link to={action.to}>
              <action.icon className="mr-2 h-4 w-4" />
              {action.label}
            </Link>
          </Button>
        )}
      </div>
    </section>
  );
}