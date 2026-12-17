"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default function ClientCaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ["client-case", id],
    queryFn: () =>
      api<{
        title: string;
        status: string;
        court_name?: string;
        stage_name?: string;
        next_hearing_date?: string;
        parties: { name: string; side: string; role: string }[];
        hearings: {
          id: number;
          hearing_date: string;
          proceedings: string;
          client_note?: string;
          outcome_name?: string;
          next_date?: string;
        }[];
      }>(`/api/clients/portal/cases/${id}/`),
  });

  if (isLoading || !data) return <p className="text-xs text-muted-foreground">Loading…</p>;

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">{data.title}</h2>
        <div className="mt-1 flex gap-1.5">
          <Badge>{data.status}</Badge>
          <Badge tone="muted">{data.stage_name}</Badge>
          <Badge tone="default">Next {formatDate(data.next_hearing_date)}</Badge>
        </div>
        <p className="mt-1 text-2xs text-muted-foreground">{data.court_name}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Parties</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-xs">
          {data.parties.map((p, i) => (
            <p key={i}>
              {p.name} · {p.side} · {p.role}
            </p>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Updates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.hearings.map((h) => (
            <div key={h.id} className="rounded border border-border px-2.5 py-2">
              <p className="text-xs font-semibold">
                {formatDate(h.hearing_date)} {h.outcome_name ? `· ${h.outcome_name}` : ""}
              </p>
              {h.proceedings && (
                <p className="mt-1 text-xs" dir="auto">
                  {h.proceedings}
                </p>
              )}
              {h.client_note && <p className="mt-1 text-2xs text-primary">{h.client_note}</p>}
              <p className="mt-1 text-2xs text-muted-foreground">Next: {formatDate(h.next_date)}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
