"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Briefcase, CalendarDays, Gavel, Scale } from "lucide-react";
import { api } from "@/lib/api/client";
import { API_URL, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { KpiSkeleton, PageLoader } from "@/components/ui/page-loader";
import { DonutChart } from "@/components/charts/donut-chart";
import { BarSummaryChart } from "@/components/charts/bar-chart";
import { HearingsAreaChart } from "@/components/charts/area-chart";
import { titleCase, type ChartPoint } from "@/components/charts/theme";

type ClientDash = {
  total: number;
  active: number;
  disposed: number;
  hearings_this_week: number;
  charts?: {
    by_status: ChartPoint[];
    by_stage: ChartPoint[];
    hearings_calendar: { label: string; value: number }[];
  };
};

export default function ClientPortalPage() {
  const [q, setQ] = useState("");
  const { data: dash, isLoading } = useQuery({
    queryKey: ["client-dashboard"],
    queryFn: () => api<ClientDash>("/api/clients/portal/dashboard/"),
  });
  const { data: cases } = useQuery({
    queryKey: ["client-cases", q],
    queryFn: () =>
      api<{
        results: {
          id: number;
          title: string;
          status: string;
          stage_name?: string;
          next_hearing_date?: string;
          court_name?: string;
        }[];
      }>(q ? `/api/clients/portal/cases/?search=${encodeURIComponent(q)}` : "/api/clients/portal/cases/"),
  });

  function exportReport(fmt: "pdf" | "xlsx") {
    window.open(`${API_URL}/api/reports/export/?format=${fmt}`, "_blank");
  }

  if (isLoading || !dash) {
    return (
      <div className="space-y-4">
        <KpiSkeleton />
        <PageLoader label="Loading portal analytics…" />
      </div>
    );
  }

  const statusPoints = (dash.charts?.by_status || []).map((p) => ({
    ...p,
    name: titleCase(String(p.name)),
  }));
  const stagePoints = (dash.charts?.by_stage || []).map((p) => ({
    ...p,
    name: titleCase(String(p.name)),
  }));

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total cases" value={dash.total} icon={<Briefcase className="h-5 w-5" />} index={0} />
        <StatCard label="Active" value={dash.active} icon={<Scale className="h-5 w-5" />} index={1} />
        <StatCard label="Disposed" value={dash.disposed} tone="slate" icon={<Gavel className="h-5 w-5" />} index={2} />
        <StatCard
          label="Hearings this week"
          value={dash.hearings_this_week}
          tone="amber"
          icon={<CalendarDays className="h-5 w-5" />}
          index={3}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Status mix</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart data={statusPoints} height={200} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>By stage</CardTitle>
          </CardHeader>
          <CardContent>
            <BarSummaryChart data={stagePoints} layout="horizontal" height={200} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Next 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            <HearingsAreaChart data={dash.charts?.hearings_calendar || []} height={200} />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input className="max-w-xs" placeholder="Search my cases…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button size="sm" variant="outline" onClick={() => exportReport("pdf")}>
          Export PDF
        </Button>
        <Button size="sm" variant="outline" onClick={() => exportReport("xlsx")}>
          Export Excel
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>My cases</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(cases?.results || []).map((c) => (
            <Link
              key={c.id}
              href={`/app/portal/${c.id}`}
              className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5 hover:bg-primary-light"
            >
              <div>
                <p className="text-sm font-medium">{c.title}</p>
                <p className="text-[12px] text-muted-foreground">
                  {c.court_name} · {c.stage_name}
                </p>
              </div>
              <div className="text-right">
                <Badge tone="muted">{c.status}</Badge>
                <p className="mt-1 text-[12px] text-muted-foreground">{formatDate(c.next_hearing_date)}</p>
              </div>
            </Link>
          ))}
          {!cases?.results?.length && (
            <p className="text-sm text-muted-foreground">No cases assigned to you.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
