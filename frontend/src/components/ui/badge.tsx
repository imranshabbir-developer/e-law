import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "default",
  ...props
}: React.ComponentProps<"span"> & { tone?: "default" | "success" | "warning" | "danger" | "muted" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-2xs font-medium",
        tone === "default" && "bg-primary-light text-primary",
        tone === "success" && "bg-primary-light text-primary-dark",
        tone === "warning" && "bg-[#FDF6E3] text-warning",
        tone === "danger" && "bg-red-50 text-destructive",
        tone === "muted" && "bg-background text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}
