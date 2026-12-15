import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Design system: soft pill (light background, text of the same color). Color only marks a status.
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 font-body",
  {
    variants: {
      variant: {
        default: "bg-secondary text-secondary-foreground",
        brand: "bg-secondary text-secondary-foreground",
        secondary: "bg-muted text-muted-foreground",
        neutral: "bg-muted text-muted-foreground",
        outline: "border-border text-foreground",
        destructive: "bg-destructive/10 text-destructive",
        danger: "bg-destructive/10 text-destructive",
        success: "bg-success/10 text-success",
        warning: "bg-warning/15 text-warning-foreground",
        info: "bg-info/10 text-info",
        // Legacy names
        gold: "bg-secondary text-secondary-foreground",
        present: "bg-success/10 text-success",
        absent: "bg-destructive/10 text-destructive",
        late: "bg-warning/15 text-warning-foreground",
        excused: "bg-muted text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
