"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageLoader } from "@/components/ui/page-loader";
import { BarSummaryChart } from "@/components/charts/bar-chart";

type JuniorRow = {
  user_id: number;
  name: string;
  active_cases: number;
  hearings_recorded: number;
  open_tasks: number;
  done_tasks: number;
};

export default function OpsKpiPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["junior-kpis"],
    queryFn: () => api<{ juniors: JuniorRow[] }>("/api/tasks/kpis/juniors/"),
  });

  if (isLoading) return <PageLoader />;
  if (error) {
    return (
      <p className="text-xs text-destructive">
        {(error as Error).message || "Unable to load KPIs (firm admin only)."}
      </p>
    );
  }

  const rows = data?.juniors || [];
  const chart = rows.map((r) => ({ name: r.name, value: r.active_cases }));

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Junior advocate workload — active cases, hearings logged, and task completion.
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active cases by junior</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {chart.length ? (
              <BarSummaryChart data={chart} />
            ) : (
              <p className="text-xs text-muted-foreground">No junior advocates yet.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Detail</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {rows.map((r) => (
              <div key={r.user_id} className="rounded border border-border px-2.5 py-2 text-xs">
                <p className="font-semibold">{r.name}</p>
                <p className="mt-1 text-muted-foreground">
                  Cases {r.active_cases} · Hearings {r.hearings_recorded} · Open tasks{" "}
                  {r.open_tasks} · Done {r.done_tasks}
                </p>
              </div>
            ))}
            {!rows.length && (
              <p className="text-xs text-muted-foreground">No juniors in this firm.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
