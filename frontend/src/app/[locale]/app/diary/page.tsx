"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ThemedSelect } from "@/components/ui/themed-select";
import { formatDate, cn } from "@/lib/utils";
import { PageLoader, TableSkeleton } from "@/components/ui/page-loader";

const tabs = [
  { id: "today", label: "Today", path: "/api/diary/today/" },
  { id: "tomorrow", label: "Tomorrow", path: "/api/diary/tomorrow/" },
  { id: "week", label: "Week", path: "/api/diary/range/?mode=week" },
  { id: "month", label: "Month", path: "/api/diary/range/?mode=month" },
  { id: "upcoming", label: "Upcoming", path: "/api/diary/upcoming/" },
  { id: "pending", label: "Pending update", path: "/api/diary/pending-update/" },
  { id: "no-date", label: "No next date", path: "/api/diary/no-next-date/" },
  { id: "disposed", label: "Disposed", path: "/api/diary/disposed/" },
];

type CaseRow = {
  id: number;
  title: string;
  case_number?: string;
  year?: number;
  case_number_label?: string;
  parties_label?: string;
  court_name?: string;
  stage_name?: string;
  next_hearing_date?: string;
  advocate_name?: string;
  previous_proceedings?: string;
  next_purpose?: string;
  remarks?: string;
  status?: string;
};

function uniqueSorted(values: (string | undefined | null)[]) {
  return Array.from(new Set(values.map((v) => (v || "").trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );
}

function matchesFilters(
  c: CaseRow,
  filters: { q: string; court: string; stage: string; advocate: string }
) {
  if (filters.court && (c.court_name || "") !== filters.court) return false;
  if (filters.stage && (c.stage_name || "") !== filters.stage) return false;
  if (filters.advocate && (c.advocate_name || "") !== filters.advocate) return false;
  const q = filters.q.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    c.title,
    c.case_number,
    c.case_number_label,
    c.parties_label,
    c.court_name,
    c.stage_name,
    c.advocate_name,
    c.next_purpose,
    c.remarks,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

export default function DiaryPage() {
  const { user } = useAuth();
  const params = useSearchParams();
  const tab = params.get("tab") || "today";
  const active = tabs.find((t) => t.id === tab) || tabs[0];

  const [q, setQ] = useState("");
  const [court, setCourt] = useState("");
  const [stage, setStage] = useState("");
  const [advocate, setAdvocate] = useState("");

  useEffect(() => {
    setQ("");
    setCourt("");
    setStage("");
    setAdvocate("");
  }, [active.id]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["diary", active.id],
    queryFn: () => api<Record<string, unknown>>(active.path),
  });

  function printCauseList() {
    window.print();
  }

  const cases: CaseRow[] = useMemo(
    () =>
      (data?.cases as CaseRow[]) ||
      (data?.groups as { cases: CaseRow[] }[])?.flatMap((g) => g.cases) ||
      (data?.days as { cases: CaseRow[] }[])?.flatMap((d) => d.cases) ||
      [],
    [data]
  );

  const filters = { q, court, stage, advocate };
  const filtered = useMemo(
    () => cases.filter((c) => matchesFilters(c, filters)),
    [cases, q, court, stage, advocate]
  );

  const courtOptions = useMemo(
    () => [
      { value: "", label: "All courts" },
      ...uniqueSorted(cases.map((c) => c.court_name)).map((v) => ({ value: v, label: v })),
    ],
    [cases]
  );
  const stageOptions = useMemo(
    () => [
      { value: "", label: "All stages" },
      ...uniqueSorted(cases.map((c) => c.stage_name)).map((v) => ({ value: v, label: v })),
    ],
    [cases]
  );
  const advocateOptions = useMemo(
    () => [
      { value: "", label: "All advocates" },
      ...uniqueSorted(cases.map((c) => c.advocate_name)).map((v) => ({ value: v, label: v })),
    ],
    [cases]
  );

  const todayGroups = useMemo(() => {
    const map = new Map<string, CaseRow[]>();
    for (const c of filtered) {
      const key = c.court_name || "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([courtName, rows]) => ({ court: courtName, cases: rows }));
  }, [filtered]);

  const hasActiveFilters = Boolean(q || court || stage || advocate);
  const printable = active.id === "tomorrow" || active.id === "today";
  const listDate =
    (data?.date as string) ||
    filtered[0]?.next_hearing_date ||
    cases[0]?.next_hearing_date ||
    new Date().toISOString().slice(0, 10);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 print-hide">
        {tabs.map((t) => (
          <Link key={t.id} href={`/app/diary?tab=${t.id}`}>
            <Button size="sm" variant={t.id === active.id ? "default" : "outline"}>
              {t.label}
            </Button>
          </Link>
        ))}
        {printable && (
          <Button size="sm" variant="secondary" className="ml-auto" onClick={printCauseList}>
            Print cause list
          </Button>
        )}
      </div>

      <Card className="print-hide border-primary/15 bg-gradient-to-br from-card to-primary-light/40">
        <CardContent className="space-y-3 pt-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">
                Filters
              </p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Showing {filtered.length} of {cases.length} matter{cases.length === 1 ? "" : "s"}
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-primary/30 text-primary hover:bg-primary-light"
                onClick={() => {
                  setQ("");
                  setCourt("");
                  setStage("");
                  setAdvocate("");
                }}
              >
                <X className="mr-1 h-3.5 w-3.5" />
                Clear filters
              </Button>
            )}
          </div>

          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative xl:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/70" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search case, parties, number…"
                className="h-10 border-primary/20 bg-card pl-9 focus-visible:border-primary focus-visible:ring-primary/30"
              />
            </div>
            <ThemedSelect
              value={court}
              onChange={setCourt}
              options={courtOptions}
              placeholder="All courts"
              className="min-w-0"
            />
            <ThemedSelect
              value={stage}
              onChange={setStage}
              options={stageOptions}
              placeholder="All stages"
              className="min-w-0"
            />
            <ThemedSelect
              value={advocate}
              onChange={setAdvocate}
              options={advocateOptions}
              placeholder="All advocates"
              className="min-w-0"
            />
          </div>
        </CardContent>
      </Card>

      {printable && !isLoading && (
        <PrintableCauseList
          firmName={user?.firm_name || "Law Firm"}
          address={user?.firm_address || ""}
          phone={user?.firm_phone || user?.phone || ""}
          email={user?.email || ""}
          dateLabel={formatDate(listDate)}
          cases={filtered}
        />
      )}

      <div className={cn(printable && "print-hide")}>
        {isLoading ? (
          <Card>
            <CardContent className="space-y-4 pt-5">
              <TableSkeleton rows={6} />
              <PageLoader label="Loading diary…" />
            </CardContent>
          </Card>
        ) : active.id === "week" || active.id === "month" ? (
          <Card>
            <CardHeader>
              <CardTitle>
                {formatDate(data?.start as string)} – {formatDate(data?.end as string)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-3 flex flex-wrap gap-2">
                {Object.entries((data?.counts as Record<string, number>) || {}).map(
                  ([date, count]) => (
                    <Badge key={date}>
                      {formatDate(date)} · {count}
                    </Badge>
                  )
                )}
              </div>
              <CaseList cases={filtered} />
            </CardContent>
          </Card>
        ) : active.id === "today" ? (
          <div className="space-y-3">
            {todayGroups.map((g) => (
              <Card key={g.court}>
                <CardHeader>
                  <CardTitle>{g.court}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CaseList cases={g.cases} showProceedings />
                </CardContent>
              </Card>
            ))}
            {!todayGroups.length && (
              <p className="text-[13px] text-muted-foreground">
                {hasActiveFilters ? "No matters match these filters." : "No hearings today."}
              </p>
            )}
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>
                {active.id === "tomorrow"
                  ? `Cause list — ${formatDate(data?.date as string)}`
                  : active.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error && <p className="text-[13px] text-destructive">Failed to load diary.</p>}
              <CaseList cases={filtered} showProceedings={active.id === "tomorrow"} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function PrintableCauseList({
  firmName,
  address,
  phone,
  email,
  dateLabel,
  cases,
}: {
  firmName: string;
  address: string;
  phone: string;
  email: string;
  dateLabel: string;
  cases: CaseRow[];
}) {
  const contact = [phone ? `Tel: ${phone}` : "", email ? `Email: ${email}` : ""]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <div className="cause-print-sheet hidden print:block">
      <header className="cause-print-header">
        <h1 className="cause-print-firm">{firmName}</h1>
        {address ? <p className="cause-print-address">{address}</p> : null}
        {contact ? <p className="cause-print-contact">{contact}</p> : null}
      </header>

      <h2 className="cause-print-title">Cause List</h2>
      <p className="cause-print-meta">
        Date of hearing: {dateLabel} &nbsp;|&nbsp; Total matters: {cases.length}
      </p>

      <table>
        <thead>
          <tr>
            <th style={{ width: "7%" }}>Sr. No.</th>
            <th style={{ width: "16%" }}>Case Number</th>
            <th style={{ width: "28%" }}>Parties</th>
            <th style={{ width: "22%" }}>Court Name</th>
            <th style={{ width: "27%" }}>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {cases.map((c, idx) => {
            const caseNo =
              c.case_number_label ||
              (c.case_number && c.year ? `${c.case_number}/${c.year}` : c.case_number) ||
              "—";
            const parties = c.parties_label || c.title || "—";
            const remarks =
              c.remarks ||
              [c.next_purpose, c.previous_proceedings].filter(Boolean).join(" | ") ||
              "—";
            return (
              <tr key={c.id}>
                <td style={{ textAlign: "center" }}>{idx + 1}</td>
                <td>{caseNo}</td>
                <td>{parties}</td>
                <td>{c.court_name || "—"}</td>
                <td>{remarks}</td>
              </tr>
            );
          })}
          {!cases.length && (
            <tr>
              <td colSpan={5} style={{ textAlign: "center" }}>
                No matters listed for this date.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <p
        style={{
          marginTop: 16,
          fontSize: "9.5pt",
          color: "#444",
          textAlign: "center",
        }}
      >
        Generated by e-Wakeel for {firmName}. Confidential — for chamber use only.
      </p>
    </div>
  );
}

function CaseList({
  cases,
  loading,
  showProceedings,
}: {
  cases: CaseRow[];
  loading?: boolean;
  showProceedings?: boolean;
}) {
  if (loading) return <p className="text-xs text-muted-foreground">Loading…</p>;
  if (!cases.length) return <p className="text-xs text-muted-foreground">Nothing here yet.</p>;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-xs">
          <thead className="text-2xs uppercase text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-1.5 pr-2 font-medium">Case</th>
              <th className="py-1.5 pr-2 font-medium">Court</th>
              <th className="py-1.5 pr-2 font-medium">Stage</th>
              <th className="py-1.5 pr-2 font-medium">Date</th>
              <th className="py-1.5 font-medium">Advocate</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id} className="border-b border-border/70 hover:bg-primary-light/50">
                <td className="py-2 pr-2">
                  <Link href={`/app/cases/${c.id}`} className="font-medium text-primary hover:underline">
                    {c.title}
                  </Link>
                  {showProceedings && c.next_purpose && (
                    <p className="text-2xs text-muted-foreground">{c.next_purpose}</p>
                  )}
                  {showProceedings && c.previous_proceedings && (
                    <p className="text-2xs text-muted-foreground line-clamp-2" dir="auto">
                      {c.previous_proceedings}
                    </p>
                  )}
                </td>
                <td className="py-2 pr-2 text-primary">{c.court_name || "—"}</td>
                <td className="py-2 pr-2">{c.stage_name || "—"}</td>
                <td className="py-2 pr-2">{formatDate(c.next_hearing_date)}</td>
                <td className="py-2">{c.advocate_name || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2 md:hidden">
        {cases.map((c) => (
          <Link key={c.id} href={`/app/cases/${c.id}`} className="block rounded border border-border p-2.5">
            <p className="text-xs font-medium">{c.title}</p>
            <p className="mt-1 text-2xs text-muted-foreground">
              {c.court_name} · {formatDate(c.next_hearing_date)}
            </p>
            <Badge className="mt-1.5" tone="muted">
              {c.stage_name || c.status}
            </Badge>
          </Link>
        ))}
      </div>
    </>
  );
}
