"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/page-loader";
import { formatDate } from "@/lib/utils";

type CaseRow = {
  id: number;
  title: string;
  case_number?: string;
  year?: number;
  court_name?: string;
  stage_name?: string;
  next_hearing_date?: string;
  status: string;
  advocate_name?: string;
  date_awaited?: boolean;
};

export default function CasesPage() {
  const [q, setQ] = useState("");
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["cases", q],
    queryFn: () =>
      api<{ results: CaseRow[]; count: number }>(
        q ? `/api/cases/?search=${encodeURIComponent(q)}` : "/api/cases/?page_size=50"
      ),
  });

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search title, number, FIR, file no…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-md"
        />
        {isFetching && !isLoading && (
          <span className="text-[12px] text-primary">Refreshing…</span>
        )}
        <Link href="/app/cases/new" className="ml-auto">
          <Button>Add case</Button>
        </Link>
      </div>

      <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>All cases</CardTitle>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {data?.count != null ? `${data.count} matter(s) in your scope` : "Live firm data"}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && <TableSkeleton rows={8} />}
          {!isLoading && (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-[13px]">
                  <thead className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="py-2.5 pr-3 font-semibold">Title</th>
                      <th className="py-2.5 pr-3 font-semibold">No.</th>
                      <th className="py-2.5 pr-3 font-semibold">Court</th>
                      <th className="py-2.5 pr-3 font-semibold">Stage</th>
                      <th className="py-2.5 pr-3 font-semibold">Advocate</th>
                      <th className="py-2.5 pr-3 font-semibold">Next date</th>
                      <th className="py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.results || []).map((c) => (
                      <tr key={c.id} className="border-b border-border/70 hover:bg-primary-light/50">
                        <td className="py-3 pr-3">
                          <Link
                            href={`/app/cases/${c.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {c.title}
                          </Link>
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          {c.case_number}
                          {c.year ? `/${c.year}` : ""}
                        </td>
                        <td className="py-3 pr-3">{c.court_name}</td>
                        <td className="py-3 pr-3">{c.stage_name}</td>
                        <td className="py-3 pr-3">{c.advocate_name || "—"}</td>
                        <td className="py-3 pr-3">
                          {c.date_awaited ? (
                            <Badge tone="warning">Date awaited</Badge>
                          ) : (
                            formatDate(c.next_hearing_date)
                          )}
                        </td>
                        <td className="py-3">
                          <Badge tone={c.status === "disposed" ? "muted" : "success"}>
                            {c.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-2 md:hidden">
                {(data?.results || []).map((c) => (
                  <Link
                    key={c.id}
                    href={`/app/cases/${c.id}`}
                    className="block rounded-xl border border-border p-3"
                  >
                    <p className="text-[14px] font-medium">{c.title}</p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      {c.court_name} · {formatDate(c.next_hearing_date)}
                    </p>
                  </Link>
                ))}
              </div>
              {!data?.results?.length && (
                <div className="py-8 text-center">
                  <p className="text-[14px] text-muted-foreground">No cases yet.</p>
                  <Link href="/app/cases/new" className="mt-3 inline-block">
                    <Button size="sm">Register first case</Button>
                  </Link>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
