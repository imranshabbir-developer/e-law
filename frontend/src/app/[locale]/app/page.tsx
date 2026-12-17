"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CalendarDays,
  Clock3,
  Gavel,
  Scale,
  Users,
} from "lucide-react";
import { api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { KpiSkeleton, PageLoader } from "@/components/ui/page-loader";
import { DonutChart } from "@/components/charts/donut-chart";
import { BarSummaryChart } from "@/components/charts/bar-chart";
import { HearingsAreaChart } from "@/components/charts/area-chart";
import { titleCase, type ChartPoint } from "@/components/charts/theme";
import { formatDate } from "@/lib/utils";

type ChartBundle = {
  by_status: ChartPoint[];
  by_category?: ChartPoint[];
  by_stage: ChartPoint[];
  by_district?: ChartPoint[];
  by_court_level?: ChartPoint[];
  by_priority?: ChartPoint[];
  hearings_calendar: { date: string; label: string; value: number }[];
  workload?: { name: string; value: number; username?: string; active_cases?: number }[];
};

type FirmStats = {
  role: string;
  todays_hearings: number;
  active_cases: number;
  pending_updates: number;
  date_awaited: number;
  disposed: number;
  upcoming_week: number;
  high_priority: number;
  charts: ChartBundle;
  workload?: { name: string; value: number; username?: string; active_cases?: number }[];
  platform?: {
    firms_total: number;
    firms_active: number;
    firms_suspended: number;
    users_total: number;
    cases_total: number;
    cases_active: number;
    firms_by_status: ChartPoint[];
    top_firms: { name: string; value: number; users: number; status: string }[];
  };
};

type ClientDash = {
  total: number;
  active: number;
  disposed: number;
  hearings_this_week: number;
  date_awaited?: number;
  charts: ChartBundle;
  recently_updated: {
    id: number;
    title: string;
    next_hearing_date?: string;
    status: string;
  }[];
};

function ChartCard({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{title}</CardTitle>
          {hint ? <p className="mt-1 text-[12px] text-muted-foreground">{hint}</p> : null}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function legend(points: ChartPoint[]) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {points.map((p, i) => (
        <span key={p.name} className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: ["#006838", "#0f8a4b", "#c9a227", "#2f6b4f", "#5a9e78"][i % 5] }}
          />
          {titleCase(String(p.name))} · {p.value}
        </span>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role;
  const isClient = role === "client";
  const isSuper = role === "super_admin";
  const isFirmLead = role === "firm_admin" || isSuper;

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<FirmStats>("/api/cases/dashboard/"),
    enabled: !isClient,
  });

  const { data: portal, isLoading: portalLoading } = useQuery({
    queryKey: ["client-dashboard"],
    queryFn: () => api<ClientDash>("/api/clients/portal/dashboard/"),
    enabled: isClient,
  });

  const { data: today } = useQuery({
    queryKey: ["diary-today"],
    queryFn: () =>
      api<{ groups: { court: string; cases: { id: number; title: string; next_purpose?: string }[] }[] }>(
        "/api/diary/today/"
      ),
    enabled: !isClient,
  });

  if (isClient) {
    if (portalLoading || !portal) {
      return (
        <div className="space-y-4">
          <KpiSkeleton />
          <PageLoader label="Loading client dashboard…" />
        </div>
      );
    }

    const statusPoints = (portal.charts?.by_status || []).map((p) => ({
      ...p,
      name: titleCase(String(p.name)),
    }));
    const stagePoints = (portal.charts?.by_stage || []).map((p) => ({
      ...p,
      name: titleCase(String(p.name)),
    }));

    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Client overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live status of cases shared with your login — timelines only, no internal notes.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total cases" value={portal.total} icon={<Briefcase className="h-5 w-5" />} index={0} />
          <StatCard label="Active" value={portal.active} tone="green" icon={<Scale className="h-5 w-5" />} index={1} />
          <StatCard label="Disposed" value={portal.disposed} tone="slate" icon={<Gavel className="h-5 w-5" />} index={2} />
          <StatCard
            label="Hearings this week"
            value={portal.hearings_this_week}
            tone="amber"
            icon={<CalendarDays className="h-5 w-5" />}
            index={3}
          />
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <ChartCard title="Case status" hint="Mix of your matter portfolio">
            <DonutChart data={statusPoints} />
            {legend(statusPoints)}
          </ChartCard>
          <ChartCard title="By stage" hint="Where your matters currently stand">
            <BarSummaryChart data={stagePoints} layout="horizontal" height={220} />
          </ChartCard>
          <ChartCard title="Next 14 days" hint="Upcoming hearing load">
            <HearingsAreaChart data={portal.charts?.hearings_calendar || []} height={220} />
          </ChartCard>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Recently updated</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(portal.recently_updated || []).map((c) => (
              <Link
                key={c.id}
                href={`/app/portal/${c.id}`}
                className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5 hover:bg-primary-light"
              >
                <span className="text-sm font-medium">{c.title}</span>
                <span className="text-[12px] text-muted-foreground">{formatDate(c.next_hearing_date)}</span>
              </Link>
            ))}
            {!portal.recently_updated?.length && (
              <p className="text-sm text-muted-foreground">No cases yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading || !stats) {
    return (
      <div className="space-y-4">
        <KpiSkeleton />
        <PageLoader label="Loading dashboard analytics…" />
      </div>
    );
  }

  const charts = stats.charts;
  const statusPoints = (charts.by_status || []).map((p) => ({ ...p, name: titleCase(String(p.name)) }));
  const categoryPoints = (charts.by_category || []).map((p) => ({ ...p, name: titleCase(String(p.name)) }));
  const stagePoints = (charts.by_stage || []).map((p) => ({ ...p, name: titleCase(String(p.name)) }));
  const districtPoints = (charts.by_district || []).map((p) => ({ ...p, name: titleCase(String(p.name)) }));
  const courtLevelPoints = (charts.by_court_level || []).map((p) => ({
    ...p,
    name: titleCase(String(p.name)),
  }));
  const workloadPoints = (charts.workload || stats.workload || []).map((w) => ({
    name: w.name || w.username || "Advocate",
    value: w.value ?? w.active_cases ?? 0,
  }));
  const roleLabel =
    role === "firm_admin"
      ? "Firm dashboard"
      : role === "junior"
        ? "Advocate dashboard"
        : role === "munshi"
          ? "Clerk dashboard"
          : role === "super_admin"
            ? "Platform dashboard"
            : "Dashboard";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{roleLabel}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live figures from your {isSuper ? "platform" : "scoped"} case diary — refreshed from the API.
          </p>
        </div>
        <Badge tone="success">{user?.firm_name || user?.role?.replace("_", " ")}</Badge>
      </div>

      {isSuper && stats.platform ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Active firms"
            value={stats.platform.firms_active}
            hint={`${stats.platform.firms_total} total · ${stats.platform.firms_suspended} suspended`}
            href="/app/firms"
            icon={<Building2 className="h-5 w-5" />}
            index={0}
          />
          <StatCard
            label="Users"
            value={stats.platform.users_total}
            href="/app/staff"
            icon={<Users className="h-5 w-5" />}
            index={1}
          />
          <StatCard
            label="Platform cases"
            value={stats.platform.cases_total}
            hint={`${stats.platform.cases_active} active`}
            href="/app/cases"
            icon={<Briefcase className="h-5 w-5" />}
            index={2}
          />
          <StatCard
            label="Today's hearings"
            value={stats.todays_hearings}
            href="/app/diary?tab=today"
            tone="amber"
            icon={<CalendarDays className="h-5 w-5" />}
            index={3}
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <StatCard
            label="Today's hearings"
            value={stats.todays_hearings}
            href="/app/diary?tab=today"
            icon={<CalendarDays className="h-5 w-5" />}
            index={0}
          />
          <StatCard
            label="Active cases"
            value={stats.active_cases}
            href="/app/cases"
            icon={<Scale className="h-5 w-5" />}
            index={1}
          />
          <StatCard
            label="Pending update"
            value={stats.pending_updates}
            href="/app/diary?tab=pending"
            tone="amber"
            icon={<Clock3 className="h-5 w-5" />}
            index={2}
          />
          <StatCard
            label="Date awaited"
            value={stats.date_awaited}
            href="/app/diary?tab=no-date"
            tone="amber"
            icon={<AlertTriangle className="h-5 w-5" />}
            index={3}
          />
          <StatCard
            label="Next 7 days"
            value={stats.upcoming_week}
            href="/app/diary?tab=week"
            icon={<CalendarDays className="h-5 w-5" />}
            index={4}
          />
          <StatCard
            label="High priority"
            value={stats.high_priority}
            tone="rose"
            icon={<Gavel className="h-5 w-5" />}
            index={5}
          />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard title="Case status mix" hint="Active vs disposed portfolio">
          <DonutChart data={statusPoints} />
          {legend(statusPoints)}
        </ChartCard>
        <ChartCard title="Hearings — next 14 days" hint="Diary pressure by day">
          <HearingsAreaChart data={charts.hearings_calendar || []} />
        </ChartCard>
        <ChartCard
          title={isFirmLead ? "Workload by advocate" : "By court level"}
          hint={isFirmLead ? "Active matters assigned" : "Where your matters are listed"}
        >
          <BarSummaryChart
            data={isFirmLead ? workloadPoints : courtLevelPoints}
            layout="horizontal"
            height={240}
          />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="By category" hint="Civil, criminal and other buckets">
          <BarSummaryChart data={categoryPoints} height={260} />
        </ChartCard>
        <ChartCard title="By stage" hint="Procedural stage of active cases">
          <BarSummaryChart data={stagePoints} layout="horizontal" height={260} />
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="By district" hint="Punjab districts with active load">
          <BarSummaryChart data={districtPoints} layout="horizontal" height={260} />
        </ChartCard>

        {isSuper && stats.platform ? (
          <ChartCard title="Top firms by cases" hint="Platform case volume">
            <BarSummaryChart
              data={stats.platform.top_firms.map((f) => ({ name: f.name, value: f.value }))}
              layout="horizontal"
              height={260}
            />
          </ChartCard>
        ) : (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Today by court</CardTitle>
                <p className="mt-1 text-[12px] text-muted-foreground">Cause list for today</p>
              </div>
              <Link href="/app/diary?tab=today" className="text-[12px] font-medium text-primary hover:underline">
                Open diary
              </Link>
            </CardHeader>
            <CardContent className="max-h-[280px] space-y-3 overflow-auto">
              {(today?.groups || []).map((g) => (
                <div key={g.court}>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {g.court}
                  </p>
                  <div className="space-y-1">
                    {g.cases.map((c) => (
                      <Link
                        key={c.id}
                        href={`/app/cases/${c.id}`}
                        className="block rounded-lg border border-border px-2.5 py-2 hover:bg-primary-light"
                      >
                        <p className="text-sm font-medium">{c.title}</p>
                        {c.next_purpose && (
                          <p className="text-[12px] text-muted-foreground">{c.next_purpose}</p>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
              {!today?.groups?.length && (
                <p className="text-sm text-muted-foreground">No hearings today.</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
