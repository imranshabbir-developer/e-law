"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  green: "bg-primary-light text-primary",
  amber: "bg-[#FDF6E3] text-warning",
  slate: "bg-background text-muted-foreground",
  rose: "bg-red-50 text-destructive",
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon,
  href,
  tone = "green",
  index = 0,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon?: ReactNode;
  href?: string;
  tone?: keyof typeof tones;
  index?: number;
}) {
  const body = (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.22 }}
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-[0_4px_24px_rgba(26,36,32,0.04)] transition",
        href && "hover:border-primary/35 hover:shadow-[0_8px_28px_rgba(0,104,56,0.08)]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-[1.65rem] font-semibold leading-none tracking-tight tabular-nums text-foreground">
            {value}
          </p>
          {hint ? <p className="mt-2 text-[11px] text-muted-foreground">{hint}</p> : null}
        </div>
        {icon ? (
          <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", tones[tone])}>
            {icon}
          </span>
        ) : null}
      </div>
    </motion.article>
  );

  if (href) return <Link href={href}>{body}</Link>;
  return body;
}
