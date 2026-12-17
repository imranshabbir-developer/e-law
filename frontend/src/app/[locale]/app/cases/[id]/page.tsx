"use client";

import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { motion } from "motion/react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemedSelect } from "@/components/ui/themed-select";
import { ThemedDateField } from "@/components/ui/themed-date";
import { PageLoader } from "@/components/ui/page-loader";
import { formatDate } from "@/lib/utils";
import { useState } from "react";

type Hearing = {
  id: number;
  hearing_date: string;
  proceedings: string;
  outcome_name?: string;
  next_date?: string;
  next_purpose?: string;
  client_note?: string;
  internal_note?: string;
  stage_name?: string;
};

type CaseDetail = {
  id: number;
  title: string;
  case_number?: string;
  year?: number;
  court_name?: string;
  stage_name?: string;
  status: string;
  next_hearing_date?: string;
  date_awaited?: boolean;
  advocate_name?: string;
  side_represented?: string;
  subject?: string;
  is_criminal?: boolean;
  fir_number?: string;
  parties: { id: number; side: string; name: string; role: string }[];
  hearings: Hearing[];
  notices: {
    id: number;
    issued_to: string;
    issue_date: string;
    served_status: string;
    service_mode?: string;
    process_server?: string;
    attempts?: {
      id: number;
      attempt_date: string;
      mode: string;
      result: string;
      notes: string;
    }[];
  }[];
  misc_applications: { id: number; application_type: string; status: string; notes: string }[];
  city_conflict_warnings?: { title: string; city: string }[];
  duplicate_warnings?: { title: string }[];
};

export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [showHearing, setShowHearing] = useState(false);

  const { data: caseData, isLoading } = useQuery({
    queryKey: ["case", id],
    queryFn: () => api<CaseDetail>(`/api/cases/${id}/`),
  });

  const { data: outcomes } = useQuery({
    queryKey: ["outcomes"],
    queryFn: () => api<{ results: { id: number; name: string }[] }>("/api/masterdata/hearing-outcomes/"),
  });
  const { data: stages } = useQuery({
    queryKey: ["stages-all"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>("/api/masterdata/stages/?page_size=100"),
  });
  const { data: disposalResults } = useQuery({
    queryKey: ["disposal"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>(
        "/api/masterdata/disposal-results/?page_size=100"
      ),
  });

  const hearingForm = useForm({
    defaultValues: {
      hearing_date: new Date().toISOString().slice(0, 10),
      proceedings: "",
      outcome: "",
      next_date: "",
      next_purpose: "",
      task_before_next: "",
      internal_note: "",
      client_note: "",
      date_awaited: false,
      stage: "",
      adjourned_by: "",
    },
  });

  const hearingMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api<{ city_conflict_warnings?: { title: string; city: string }[] }>(`/api/cases/${id}/hearings/`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: (res) => {
      toast.success("Hearing recorded");
      if (res.city_conflict_warnings?.length) {
        toast.warning(`City conflict: ${res.city_conflict_warnings[0].title} (${res.city_conflict_warnings[0].city})`);
      }
      setShowHearing(false);
      hearingForm.reset();
      qc.invalidateQueries({ queryKey: ["case", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const disposeMut = useMutation({
    mutationFn: (body: { disposal_result: number; disposal_date: string }) =>
      api(`/api/cases/${id}/dispose/`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Case disposed");
      qc.invalidateQueries({ queryKey: ["case", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reopenMut = useMutation({
    mutationFn: () =>
      api(`/api/cases/${id}/reopen/`, {
        method: "POST",
        body: JSON.stringify({ date_awaited: true }),
      }),
    onSuccess: () => {
      toast.success("Case reopened");
      qc.invalidateQueries({ queryKey: ["case", id] });
    },
  });

  const miscForm = useForm({ defaultValues: { application_type: "", notes: "" } });
  const miscMut = useMutation({
    mutationFn: (body: Record<string, string>) =>
      api(`/api/cases/${id}/misc-applications/`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Application added");
      miscForm.reset();
      qc.invalidateQueries({ queryKey: ["case", id] });
    },
  });

  const noticeForm = useForm({
    defaultValues: {
      issued_to: "",
      issue_date: new Date().toISOString().slice(0, 10),
      served_status: "pending",
      service_mode: "",
      process_server: "",
      notes: "",
    },
  });
  const noticeMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api(`/api/cases/${id}/notices/`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Notice added");
      noticeForm.reset({
        issued_to: "",
        issue_date: new Date().toISOString().slice(0, 10),
        served_status: "pending",
        service_mode: "",
        process_server: "",
        notes: "",
      });
      qc.invalidateQueries({ queryKey: ["case", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const attemptForm = useForm({
    defaultValues: {
      notice_id: "",
      attempt_date: new Date().toISOString().slice(0, 10),
      mode: "",
      result: "",
      notes: "",
    },
  });
  const attemptMut = useMutation({
    mutationFn: (payload: { notice_id: string; body: Record<string, unknown> }) =>
      api(`/api/cases/notices/${payload.notice_id}/attempts/`, {
        method: "POST",
        body: JSON.stringify(payload.body),
      }),
    onSuccess: () => {
      toast.success("Service attempt logged");
      attemptForm.reset({
        notice_id: "",
        attempt_date: new Date().toISOString().slice(0, 10),
        mode: "",
        result: "",
        notes: "",
      });
      qc.invalidateQueries({ queryKey: ["case", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !caseData) {
    return <PageLoader label="Loading case details…" />;
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{caseData.title}</h2>
          <p className="text-[13px] text-muted-foreground">
            {caseData.case_number}
            {caseData.year ? `/${caseData.year}` : ""} · {caseData.court_name}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge>{caseData.status}</Badge>
            <Badge tone="muted">{caseData.stage_name}</Badge>
            {caseData.date_awaited && <Badge tone="warning">Date awaited</Badge>}
            {!caseData.date_awaited && (
              <Badge tone="default">Next {formatDate(caseData.next_hearing_date)}</Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {caseData.status !== "disposed" && (
            <Button size="sm" onClick={() => setShowHearing((s) => !s)}>
              Update hearing
            </Button>
          )}
          {caseData.status === "disposed" ? (
            <Button size="sm" variant="outline" onClick={() => reopenMut.mutate()}>
              Reopen
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const result = disposalResults?.results?.[0]?.id;
                if (!result) return toast.error("No disposal results seeded");
                disposeMut.mutate({
                  disposal_result: result,
                  disposal_date: new Date().toISOString().slice(0, 10),
                });
              }}
            >
              Mark disposed
            </Button>
          )}
        </div>
      </div>

      {!!caseData.city_conflict_warnings?.length && (
        <Card className="border-warning/40 bg-[#FDF6E3]">
          <CardContent className="py-2 text-xs text-warning">
            Advocate has hearings in other cities the same day:{" "}
            {caseData.city_conflict_warnings.map((w) => `${w.title} (${w.city})`).join(", ")}
          </CardContent>
        </Card>
      )}

      {showHearing && (
        <Card>
          <CardHeader>
            <CardTitle>Hearing update</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
              onSubmit={hearingForm.handleSubmit((v) =>
                hearingMut.mutate({
                  ...v,
                  outcome: v.outcome ? Number(v.outcome) : null,
                  stage: v.stage ? Number(v.stage) : null,
                  next_date: v.date_awaited ? null : v.next_date || null,
                })
              )}
            >
              <div>
                <Label>Hearing date</Label>
                <Controller
                  control={hearingForm.control}
                  name="hearing_date"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedDateField value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
              <div>
                <Label>Outcome</Label>
                <Controller
                  control={hearingForm.control}
                  name="outcome"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(outcomes?.results || []).map((o) => ({
                        value: String(o.id),
                        label: o.name,
                      }))}
                      placeholder="Select outcome"
                    />
                  )}
                />
              </div>
              <div>
                <Label>Stage</Label>
                <Controller
                  control={hearingForm.control}
                  name="stage"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(stages?.results || []).map((o) => ({
                        value: String(o.id),
                        label: o.name,
                      }))}
                      placeholder="Select stage"
                      searchable
                    />
                  )}
                />
              </div>
              <div>
                <Label>Adjourned by</Label>
                <Controller
                  control={hearingForm.control}
                  name="adjourned_by"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "", label: "—" },
                        { value: "us", label: "Us" },
                        { value: "opposite", label: "Opposite party" },
                        { value: "court", label: "Court" },
                      ]}
                    />
                  )}
                />
              </div>
              <div>
                <Label>Next date</Label>
                <Controller
                  control={hearingForm.control}
                  name="next_date"
                  render={({ field }) => (
                    <ThemedDateField
                      value={field.value}
                      onChange={field.onChange}
                      disabled={!!hearingForm.watch("date_awaited")}
                    />
                  )}
                />
              </div>
              <div className="flex items-end">
                <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-[13px]">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[color:var(--primary)]"
                    {...hearingForm.register("date_awaited")}
                  />
                  Date awaited
                </label>
              </div>
              <div className="md:col-span-2 xl:col-span-3">
                <Label>Proceedings</Label>
                <Textarea {...hearingForm.register("proceedings")} />
              </div>
              <div>
                <Label>Purpose of next date</Label>
                <Input {...hearingForm.register("next_purpose")} />
              </div>
              <div>
                <Label>Task before next date</Label>
                <Input {...hearingForm.register("task_before_next")} />
              </div>
              <div className="hidden xl:block" />
              <div>
                <Label>Internal note</Label>
                <Textarea {...hearingForm.register("internal_note")} />
              </div>
              <div>
                <Label>Client note</Label>
                <Textarea {...hearingForm.register("client_note")} />
              </div>
              <div className="md:col-span-2 xl:col-span-3">
                <Button type="submit" disabled={hearingMut.isPending}>
                  Save hearing
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {caseData.hearings.map((h, i) => (
              <motion.div
                key={h.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="rounded border border-border px-2.5 py-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold">{formatDate(h.hearing_date)}</span>
                  {h.outcome_name && <Badge tone="muted">{h.outcome_name}</Badge>}
                  {h.stage_name && <Badge>{h.stage_name}</Badge>}
                </div>
                {h.proceedings && (
                  <p className="mt-1 text-xs text-foreground" dir="auto">
                    {h.proceedings}
                  </p>
                )}
                <p className="mt-1 text-2xs text-muted-foreground">
                  Next: {formatDate(h.next_date)} {h.next_purpose ? `· ${h.next_purpose}` : ""}
                </p>
                {h.client_note && <p className="mt-1 text-2xs text-primary">Client: {h.client_note}</p>}
                {h.internal_note && (
                  <p className="mt-1 text-2xs text-warning">Internal: {h.internal_note}</p>
                )}
              </motion.div>
            ))}
            {!caseData.hearings.length && <p className="text-xs text-muted-foreground">No hearings recorded yet.</p>}
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Parties</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {caseData.parties.map((p) => (
                <div key={p.id} className="text-xs">
                  <span className="font-medium">{p.name}</span>
                  <span className="text-muted-foreground"> · {p.side} · {p.role}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-xs">
              <p>Advocate: {caseData.advocate_name}</p>
              <p>Side: {caseData.side_represented}</p>
              {caseData.is_criminal && <p>FIR: {caseData.fir_number || "—"}</p>}
              {caseData.subject && <p className="text-muted-foreground" dir="auto">{caseData.subject}</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Notices / summons</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {caseData.notices.map((n) => (
                <div key={n.id} className="rounded border border-border px-2 py-1.5 text-xs">
                  <p className="font-medium">
                    {n.issued_to} · {formatDate(n.issue_date)}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="muted">{n.served_status}</Badge>
                    {n.service_mode && <Badge>{n.service_mode}</Badge>}
                  </div>
                  {(n.attempts || []).map((a) => (
                    <p key={a.id} className="mt-1 text-2xs text-muted-foreground">
                      Attempt {formatDate(a.attempt_date)}
                      {a.mode ? ` · ${a.mode}` : ""}
                      {a.result ? ` · ${a.result}` : ""}
                    </p>
                  ))}
                </div>
              ))}
              <form
                className="space-y-2 border-t border-border pt-2"
                onSubmit={noticeForm.handleSubmit((v) =>
                  noticeMut.mutate({
                    ...v,
                    service_mode: v.service_mode || "",
                  })
                )}
              >
                <Input placeholder="Issued to" {...noticeForm.register("issued_to", { required: true })} />
                <Controller
                  control={noticeForm.control}
                  name="issue_date"
                  render={({ field }) => (
                    <ThemedDateField value={field.value} onChange={field.onChange} />
                  )}
                />
                <Controller
                  control={noticeForm.control}
                  name="served_status"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "pending", label: "Pending" },
                        { value: "served", label: "Served" },
                        { value: "unserved", label: "Unserved" },
                      ]}
                    />
                  )}
                />
                <Controller
                  control={noticeForm.control}
                  name="service_mode"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "personal", label: "Personal" },
                        { value: "registered_post", label: "Registered post" },
                        { value: "courier", label: "Courier" },
                        { value: "affixation", label: "Affixation" },
                        { value: "publication", label: "Publication" },
                        { value: "other", label: "Other" },
                      ]}
                      placeholder="Service mode"
                    />
                  )}
                />
                <Input placeholder="Process server" {...noticeForm.register("process_server")} />
                <Button size="sm" type="submit">
                  Add notice
                </Button>
              </form>
              <form
                className="space-y-2 border-t border-border pt-2"
                onSubmit={attemptForm.handleSubmit((v) =>
                  attemptMut.mutate({
                    notice_id: v.notice_id,
                    body: {
                      attempt_date: v.attempt_date,
                      mode: v.mode || "",
                      result: v.result,
                      notes: v.notes,
                    },
                  })
                )}
              >
                <p className="text-2xs font-medium text-muted-foreground">Log service attempt</p>
                <Controller
                  control={attemptForm.control}
                  name="notice_id"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={caseData.notices.map((n) => ({
                        value: String(n.id),
                        label: `${n.issued_to} (${formatDate(n.issue_date)})`,
                      }))}
                      placeholder="Notice"
                    />
                  )}
                />
                <Controller
                  control={attemptForm.control}
                  name="attempt_date"
                  render={({ field }) => (
                    <ThemedDateField value={field.value} onChange={field.onChange} />
                  )}
                />
                <Input placeholder="Result" {...attemptForm.register("result")} />
                <Button size="sm" type="submit">
                  Add attempt
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Misc applications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {caseData.misc_applications.map((m) => (
                <div key={m.id} className="rounded border border-border px-2 py-1.5 text-xs">
                  <p className="font-medium">{m.application_type}</p>
                  <Badge tone="muted">{m.status}</Badge>
                </div>
              ))}
              <form
                className="space-y-2 border-t border-border pt-2"
                onSubmit={miscForm.handleSubmit((v) => miscMut.mutate(v))}
              >
                <Input placeholder="Type (stay, restoration…)" {...miscForm.register("application_type", { required: true })} />
                <Input placeholder="Notes" {...miscForm.register("notes")} />
                <Button size="sm" type="submit">Add</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
