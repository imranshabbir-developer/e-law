"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default function SearchPage() {
  const params = useSearchParams();
  const q = params.get("q") || "";
  const { data, isLoading } = useQuery({
    queryKey: ["search", q],
    queryFn: () =>
      api<{ results: { id: number; title: string; court_name?: string; next_hearing_date?: string; status: string }[] }>(
        `/api/cases/search/?q=${encodeURIComponent(q)}`
      ),
    enabled: q.length >= 2,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Search results for “{q}”</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && <p className="text-xs text-muted-foreground">Searching…</p>}
        {(data?.results || []).map((c) => (
          <Link key={c.id} href={`/app/cases/${c.id}`} className="block rounded border border-border px-2.5 py-2 hover:bg-primary-light">
            <p className="text-xs font-medium">{c.title}</p>
            <p className="text-2xs text-muted-foreground">
              {c.court_name} · {formatDate(c.next_hearing_date)} · {c.status}
            </p>
          </Link>
        ))}
        {!isLoading && !data?.results?.length && (
          <p className="text-xs text-muted-foreground">No matches.</p>
        )}
      </CardContent>
    </Card>
  );
}
