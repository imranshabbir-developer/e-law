"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { API_URL } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ReportsPage() {
  const { data } = useQuery({
    queryKey: ["firm-reports"],
    queryFn: () =>
      api<{
        active: number;
        disposed: number;
        date_awaited: number;
        workload: { assigned_advocate__username: string; active_cases: number }[];
      }>("/api/reports/firm/"),
  });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => window.open(`${API_URL}/api/reports/export/?format=pdf`, "_blank")}>
          Export PDF
        </Button>
        <Button size="sm" variant="outline" onClick={() => window.open(`${API_URL}/api/reports/export/?format=xlsx`, "_blank")}>
          Export Excel
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Active", data?.active],
          ["Disposed", data?.disposed],
          ["Date awaited", data?.date_awaited],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <CardContent className="pt-3">
              <p className="text-2xs text-muted-foreground">{label}</p>
              <p className="text-xl font-semibold">{value ?? "—"}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Per-junior workload</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {(data?.workload || []).map((w) => (
            <div key={w.assigned_advocate__username} className="flex justify-between rounded border border-border px-2 py-1.5 text-xs">
              <span>{w.assigned_advocate__username}</span>
              <Badge>{w.active_cases}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
