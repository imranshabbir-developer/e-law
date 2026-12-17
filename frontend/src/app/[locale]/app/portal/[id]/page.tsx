"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { api } from "@/lib/api/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/page-loader";
import { formatDate } from "@/lib/utils";

type TimelineEvent = {
  type: string;
  date?: string | null;
  title: string;
  summary?: string;
  meta?: Record<string, string | null | undefined>;
};

type PortalDoc = {
  id: number;
  title: string;
  category: string;
  file_url?: string;
  created_at: string;
  case_title?: string;
};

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
        advocate_name?: string;
        parties: { name: string; side: string; role: string }[];
        timeline?: TimelineEvent[];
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

  const { data: docs } = useQuery({
    queryKey: ["portal-docs", id],
    queryFn: () => api<{ results: PortalDoc[] }>(`/api/documents/portal/?case=${id}`),
  });

  if (isLoading || !data) return <PageLoader label="Loading your case…" />;

  const timeline =
    data.timeline && data.timeline.length
      ? data.timeline
      : data.hearings.map((h) => ({
          type: "hearing",
          date: h.hearing_date,
          title: h.outcome_name || "Hearing",
          summary: h.client_note || h.proceedings,
          meta: { next_date: h.next_date },
        }));

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">{data.title}</h2>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <Badge>{data.status}</Badge>
          <Badge tone="muted">{data.stage_name}</Badge>
          <Badge tone="default">Next {formatDate(data.next_hearing_date)}</Badge>
        </div>
        <p className="mt-1 text-2xs text-muted-foreground">
          {data.court_name}
          {data.advocate_name ? ` · ${data.advocate_name}` : ""}
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Case timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {timeline.map((e, i) => (
              <motion.div
                key={`${e.type}-${e.date}-${i}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="relative rounded border border-border px-2.5 py-2 pl-3"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold">{formatDate(e.date || undefined)}</span>
                  <Badge tone="muted">{e.type}</Badge>
                  <span className="text-xs">{e.title}</span>
                </div>
                {e.summary && (
                  <p className="mt-1 text-xs text-muted-foreground" dir="auto">
                    {e.summary}
                  </p>
                )}
                {e.meta?.next_date && (
                  <p className="mt-1 text-2xs text-primary">
                    Next date: {formatDate(e.meta.next_date)}
                  </p>
                )}
              </motion.div>
            ))}
            {!timeline.length && (
              <p className="text-xs text-muted-foreground">No updates yet.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3">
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
              <CardTitle>Shared documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(docs?.results || [])
                .filter((d) => !d.case_title || String(id))
                .map((d) => (
                  <div key={d.id} className="rounded border border-border px-2 py-1.5">
                    <p className="font-medium">{d.title}</p>
                    <p className="text-2xs text-muted-foreground">{d.category || "Document"}</p>
                    {d.file_url && (
                      <a
                        href={d.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        Open
                      </a>
                    )}
                  </div>
                ))}
              {!docs?.results?.length && (
                <p className="text-muted-foreground">No shared files yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
