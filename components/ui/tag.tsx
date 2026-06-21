import * as React from "react";

import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const tagVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-secondary text-secondary-foreground",
        primary: "bg-primary/15 text-primary",
        accent: "bg-accent/15 text-accent",
        outline: "border border-border text-foreground",
      },
      interactive: {
        true: "cursor-pointer hover:opacity-80",
        false: "",
      },
      selected: {
        true: "ring-2 ring-primary",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      interactive: false,
      selected: false,
    },
  },
);

export interface TagProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof tagVariants> {}

const Tag = React.forwardRef<HTMLSpanElement, TagProps>(
  ({ className, variant, interactive, selected, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        tagVariants({ variant, interactive, selected, className }),
      )}
      {...props}
    />
  ),
);
Tag.displayName = "Tag";

export { Tag, tagVariants };
