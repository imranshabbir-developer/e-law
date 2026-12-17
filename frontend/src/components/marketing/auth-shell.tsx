"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { BellRing, Building2, CalendarDays, Gavel, Scale, ShieldCheck } from "lucide-react";

const points = [
  { icon: CalendarDays, text: "Court diary that moves with every next date" },
  { icon: Scale, text: "Cases from institution through disposal" },
  { icon: BellRing, text: "Hearing reminders in Asia/Karachi time" },
  { icon: ShieldCheck, text: "Firm-isolated multi-tenant security" },
];

function JusticeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <path
        d="M60 18v14M36 40h48M40 40c0 18 8 30 20 36 12-6 20-18 20-36M60 76v18M46 94h28"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="40" cy="40" r="5" fill="currentColor" opacity="0.85" />
      <circle cx="80" cy="40" r="5" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

export function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/* Punjab / institutional green field */}
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#003820_0%,#006838_42%,#0a4d32_70%,#06281a_100%)]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div className="pointer-events-none absolute -left-24 top-10 text-accent/30">
        <JusticeMark className="h-64 w-64" />
      </div>
      <div className="pointer-events-none absolute -right-16 bottom-8 rotate-12 text-white/10">
        <JusticeMark className="h-72 w-72" />
      </div>
      <div className="pointer-events-none absolute left-1/3 top-1/4 h-72 w-72 rounded-full bg-accent/20 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-white/10 blur-[90px]" />

      {/* Floating justice motifs */}
      <Gavel className="pointer-events-none absolute left-[8%] top-[18%] h-8 w-8 text-accent/40" />
      <Building2 className="pointer-events-none absolute right-[12%] top-[22%] h-7 w-7 text-white/25" />
      <Scale className="pointer-events-none absolute bottom-[16%] left-[14%] h-9 w-9 text-white/20" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-card shadow-[0_30px_80px_rgba(0,0,0,0.35)] lg:grid-cols-[1.05fr_0.95fr]"
      >
        <div className="relative hidden overflow-hidden bg-[#004D29] p-8 text-white lg:flex lg:flex-col">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(201,162,39,0.28),transparent_42%),radial-gradient(circle_at_85%_85%,rgba(232,243,237,0.14),transparent_45%)]" />
          <div className="absolute -right-8 -top-8 text-accent/25">
            <JusticeMark className="h-40 w-40" />
          </div>
          <div className="relative z-10 flex h-full flex-col">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Scale className="h-5 w-5 text-accent" />
              </span>
              <div>
                <Link href="/" className="text-lg font-semibold tracking-tight">
                  e-Wakeel
                </Link>
                <p className="text-xs text-white/65">Digital court diary · Punjab ready</p>
              </div>
            </div>
            <p className="mt-8 text-2xl font-semibold leading-snug tracking-tight">
              Built for Pakistani chambers, juniors, munshis and clients.
            </p>
            <div className="mt-8 space-y-3">
              {points.map((p) => (
                <div
                  key={p.text}
                  className="flex items-start gap-3 rounded-xl bg-white/5 px-3 py-3 ring-1 ring-white/10"
                >
                  <p.icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <p className="text-[14px] leading-relaxed text-white/90">{p.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-auto rounded-xl border border-white/10 bg-black/15 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                Institutional green
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-white/80">
                Inspired by Pakistan’s public-service portals — with LHC seats, district forums and
                stage lists for civil, criminal, family, writ and special courts.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-center bg-card p-6 sm:p-9">
          <Link href="/" className="mb-6 inline-flex items-center gap-2 text-base font-semibold text-primary-dark lg:hidden">
            <Scale className="h-4 w-4 text-primary" />
            e-Wakeel
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.7rem]">
            {title}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </motion.div>
    </div>
  );
}
