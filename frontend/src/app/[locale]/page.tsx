"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Gavel,
  Scale,
  Shield,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: CalendarDays,
    title: "Digital court diary",
    body: "Today, tomorrow, week and month views with hearing counts, previous proceedings and purpose — ready for chamber prep the night before.",
  },
  {
    icon: Scale,
    title: "Case to disposal",
    body: "Register in under a minute, update hearings as append-only history, set the next date, and close with a disposal result when judgment is delivered.",
  },
  {
    icon: Shield,
    title: "Firm-isolated tenancy",
    body: "Every firm is a hard tenant. Staff, clients and cases never cross firm boundaries — enforced in the API, not only in the UI.",
  },
  {
    icon: Bell,
    title: "Hearing reminders",
    body: "In-app alerts one day before and on the morning of each hearing, calculated in Asia/Karachi so “today” matches the court clock.",
  },
  {
    icon: Users,
    title: "Client portal",
    body: "Issue logins to individuals or companies. Clients see timelines and status — never internal notes — and can export PDF or Excel reports.",
  },
  {
    icon: FileText,
    title: "Punjab-ready masters",
    body: "Districts, LHC seats and benches, Sessions, Civil, Magistrate, Family and special forums — with editable stages per case category.",
  },
];

const steps = [
  {
    step: "01",
    title: "Register the case",
    body: "Title, parties, court, category and first date. Optional fields can wait until after you leave the courtroom.",
  },
  {
    step: "02",
    title: "See it in the diary",
    body: "On the hearing day the matter appears under its court, with purpose and previous proceedings visible at a glance.",
  },
  {
    step: "03",
    title: "Record & set next date",
    body: "One quick form captures proceedings, outcome and next date. The diary moves forward automatically.",
  },
  {
    step: "04",
    title: "Dispose or restore",
    body: "Mark disposed with a result, or reopen on restoration with the full hearing history intact.",
  },
];

const roles = [
  { title: "Firm admin / head", body: "All firm cases, staff, clients, assignment, workload and audit." },
  { title: "Junior advocate", body: "Assigned matters, hearing updates, notes and diary for your list." },
  { title: "Munshi / clerk", body: "Fast case entry, date updates and printable cause lists." },
  { title: "Client user", body: "Read-only dashboard for their company or selected cases only." },
];

const diaryPreview = [
  { court: "Lahore High Court — Principal Seat", count: 4, sample: "Writ · Motion hearing" },
  { court: "District & Sessions Court Lahore", count: 7, sample: "Criminal · Charge" },
  { court: "Family Courts Lahore", count: 3, sample: "Family · Pre-trial reconciliation" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
              eW
            </span>
            <span className="text-base font-semibold tracking-tight text-primary-dark">e-Wakeel</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {[
              ["#features", "Features"],
              ["#how", "How it works"],
              ["#roles", "Roles"],
              ["#diary", "Diary"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition hover:bg-primary-light hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" className="h-9 px-3 text-sm">
                Login
              </Button>
            </Link>
            <Link href="/signup">
              <Button className="h-9 px-4 text-sm">Sign up free</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(0,104,56,0.14),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(201,162,39,0.12),_transparent_45%)]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(0,104,56,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,104,56,0.07) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
            maskImage: "radial-gradient(ellipse 80% 70% at 50% 30%, #000 20%, transparent 75%)",
          }}
        />
        <div className="pointer-events-none absolute -left-16 top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-24">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-light px-3 py-1 text-xs font-medium text-primary-dark">
              <Gavel className="h-3.5 w-3.5" />
              Pakistan · Punjab first · Free while we grow
            </p>
            <h1 className="mt-5 max-w-xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.08]">
              Court diary for Pakistani law firms — from institution to disposal.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
              Track next dates, proceedings, cause lists, reminders and client updates in one
              secure chamber workspace. Built for Punjab courts first — ready for every province.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup">
                <Button className="h-11 px-5 text-sm">
                  Start free for your firm
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" className="h-11 px-5 text-sm">
                  Login to dashboard
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {["No credit card", "Firm signup in minutes", "Client logins included"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  {t}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative"
          >
            <div className="absolute -inset-3 rounded-3xl bg-gradient-to-br from-primary/20 via-transparent to-accent/20 blur-xl" />
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_rgba(26,36,32,0.12)]">
              <div className="flex items-center justify-between border-b border-border bg-primary-dark px-4 py-3 text-white">
                <div>
                  <p className="text-xs text-white/70">Today · Asia/Karachi</p>
                  <p className="text-sm font-semibold">Court diary</p>
                </div>
                <span className="rounded-md bg-white/10 px-2 py-1 text-xs">14 hearings</span>
              </div>
              <div className="space-y-3 p-4">
                {diaryPreview.map((row) => (
                  <div key={row.court} className="rounded-xl border border-border bg-background/80 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{row.court}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{row.sample}</p>
                      </div>
                      <span className="rounded-md bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
                        {row.count}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="rounded-xl border border-dashed border-primary/30 bg-primary-light/50 p-3 text-sm text-primary-dark">
                  Pending update · 2 matters past date without proceedings
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-sm text-muted-foreground sm:px-6">
          <span className="inline-flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" /> Built for chambers & solo advocates
          </span>
          <span className="inline-flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" /> Printable A4 cause list
          </span>
          <span className="inline-flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" /> Role-based access & audit trail
          </span>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Product</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything a Pakistani firm needs for Phase 1 court diary
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Not a generic CRM — a workflow shaped around how advocates actually work inside and after
            court, with English and Urdu-ready text fields.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.05, duration: 0.25 }}
              className="rounded-2xl border border-border bg-card p-5 shadow-[0_4px_24px_rgba(26,36,32,0.04)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-border bg-primary-dark text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Workflow</p>
          <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
            The daily cycle, digitised
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <p className="text-sm font-semibold text-accent">{s.step}</p>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{s.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Access</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              One platform, clear roles
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              From firm head to munshi to client — everyone sees only what they should. Super admins
              manage firms and master lists across the platform.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {roles.map((r) => (
              <div key={r.title} className="rounded-2xl border border-border bg-card p-4 shadow-slim">
                <h3 className="text-sm font-semibold">{r.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Diary highlight */}
      <section id="diary" className="border-t border-border bg-[linear-gradient(180deg,#F7F9F8_0%,#E8F3ED_100%)]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Diary views</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Prepare tonight. Appear tomorrow. Update from your phone in court.
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {[
                "Today grouped by court with previous proceedings",
                "Tomorrow printable cause list for A4",
                "Pending update and date-awaited queues so nothing slips",
                "Warnings for possible duplicates and same-day multi-city conflicts",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="absolute -inset-2 rounded-3xl bg-primary/10 blur-xl" />
            <div className="relative rounded-2xl border border-border bg-card p-5 shadow-[0_16px_40px_rgba(26,36,32,0.08)]">
              <div className="flex flex-wrap gap-2">
                {["Today", "Tomorrow", "Week", "Pending", "No date", "Disposed"].map((t, i) => (
                  <span
                    key={t}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      i === 0 ? "bg-primary text-white" : "bg-primary-light text-primary-dark"
                    }`}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {["Ahmed vs State · Bail · 10:30", "Fatima vs Ali · Family · Evidence", "Writ petition · LHC · Notice"].map(
                  (line) => (
                    <div key={line} className="rounded-xl border border-border px-3 py-2.5 text-sm">
                      {line}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-white sm:px-10">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-accent/30 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-20 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="relative max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Give your firm a living court diary — free to start
            </h2>
            <p className="mt-3 text-base text-white/85">
              Sign up, invite juniors and munshis, link clients, and keep every next date under
              control. Dedicated installs on your hosting are available when you need them.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signup">
                <Button className="h-11 bg-white px-5 text-sm text-primary-dark hover:bg-primary-light">
                  Create firm account
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" className="h-11 border-white/40 px-5 text-sm text-white hover:bg-white/10">
                  I already have access
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-white">
              eW
            </span>
            <span className="font-semibold">e-Wakeel</span>
          </div>
          <p>© {new Date().getFullYear()} e-Wakeel · Court diary SaaS for Pakistan</p>
        </div>
      </footer>
    </div>
  );
}
