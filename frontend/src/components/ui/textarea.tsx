import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] leading-relaxed shadow-slim",
        "placeholder:text-muted-foreground hover:border-primary/35",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      dir="auto"
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
