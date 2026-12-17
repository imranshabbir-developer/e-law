"use client";

import { cn } from "@/lib/utils";

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-10 shadow-slim">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-[3px] border-primary-light" />
        <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-primary border-r-primary" />
        <div className="absolute inset-2 rounded-full bg-primary-light/60" />
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-1 text-[12px] text-muted-foreground">Fetching live data from your firm</p>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-11 animate-pulse rounded-lg bg-primary-light/70",
            i % 2 === 0 ? "opacity-90" : "opacity-60"
          )}
        />
      ))}
    </div>
  );
}

export function KpiSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-primary-light/70" />
      ))}
    </div>
  );
}
