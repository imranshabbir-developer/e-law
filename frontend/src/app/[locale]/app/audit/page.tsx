"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default function AuditPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["audit"],
    queryFn: () =>
      api<{
        results: {
          id: number;
          actor_name?: string;
          action: string;
          model_name: string;
          object_id: string;
          created_at: string;
        }[];
      }>("/api/audit/"),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit log</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {isLoading && <p className="text-xs text-muted-foreground">Loading…</p>}
        {(data?.results || []).map((row) => (
          <div key={row.id} className="rounded border border-border px-2.5 py-2 text-xs">
            <p className="font-medium">
              {row.action} · {row.model_name}#{row.object_id}
            </p>
            <p className="text-2xs text-muted-foreground">
              {row.actor_name || "System"} · {formatDate(row.created_at)}
            </p>
          </div>
        ))}
        {!isLoading && !data?.results?.length && (
          <p className="text-xs text-muted-foreground">No audit entries yet.</p>
        )}
      </CardContent>
    </Card>
  );
}
