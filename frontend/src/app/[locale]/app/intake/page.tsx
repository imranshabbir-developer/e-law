"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemedSelect } from "@/components/ui/themed-select";
import { PageLoader } from "@/components/ui/page-loader";

type Intake = {
  id: number;
  prospective_name: string;
  phone: string;
  opposing_party: string;
  matter_summary: string;
  status: string;
  conflict_result: string;
  conflict_hits?: { case_id: number; title: string; match: string }[];
  category?: number;
  category_name?: string;
  assigned_advocate?: number;
  advocate_name?: string;
  expected_fee?: string;
  converted_case?: number;
};

export default function IntakePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Intake | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["intakes"],
    queryFn: () => api<{ results: Intake[] }>("/api/intake/?page_size=50"),
  });
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>("/api/masterdata/categories/?page_size=100"),
  });
  const { data: staff } = useQuery({
    queryKey: ["staff-advocates"],
    queryFn: () =>
      api<{ results: { id: number; first_name: string; last_name: string; username: string; role: string }[] }>(
        "/api/auth/staff/?page_size=100"
      ),
  });

  const form = useForm({
    defaultValues: {
      prospective_name: "",
      phone: "",
      email: "",
      opposing_party: "",
      matter_summary: "",
      consultation_notes: "",
      category: "",
      assigned_advocate: "",
      expected_fee: "",
    },
  });

  const convertForm = useForm({
    defaultValues: {
      title: "",
      category: "",
      province: "",
      district: "",
      court_level: "",
      court: "",
      current_stage: "",
      side_represented: "Plaintiff",
      assigned_advocate: "",
    },
  });

  const { data: provinces } = useQuery({
    queryKey: ["provinces"],
    queryFn: () => api<{ results: { id: number; name: string }[] }>("/api/masterdata/provinces/"),
  });
  const provinceId = convertForm.watch("province");
  const { data: districts } = useQuery({
    queryKey: ["districts", provinceId],
    enabled: !!provinceId,
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>(
        `/api/masterdata/districts/?province=${provinceId}`
      ),
  });
  const districtId = convertForm.watch("district");
  const { data: courtLevels } = useQuery({
    queryKey: ["court-levels"],
    queryFn: () => api<{ results: { id: number; name: string }[] }>("/api/masterdata/court-levels/"),
  });
  const levelId = convertForm.watch("court_level");
  const { data: courts } = useQuery({
    queryKey: ["courts", districtId, levelId],
    enabled: !!districtId && !!levelId,
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>(
        `/api/masterdata/courts/?district=${districtId}&court_level=${levelId}`
      ),
  });
  const { data: stages } = useQuery({
    queryKey: ["stages-all"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>("/api/masterdata/stages/?page_size=100"),
  });

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/intake/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Intake recorded");
      form.reset();
      qc.invalidateQueries({ queryKey: ["intakes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const conflictMut = useMutation({
    mutationFn: (id: number) =>
      api<Intake>(`/api/intake/${id}/conflict-check/`, { method: "POST", body: "{}" }),
    onSuccess: (row) => {
      toast.success(
        row.conflict_hits?.length
          ? `Possible conflict: ${row.conflict_hits.length} hit(s)`
          : "Conflict clear"
      );
      setSelected(row);
      qc.invalidateQueries({ queryKey: ["intakes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const convertMut = useMutation({
    mutationFn: (payload: { id: number; body: Record<string, unknown> }) =>
      api<{ case_id: number }>(`/api/intake/${payload.id}/convert/`, {
        method: "POST",
        body: JSON.stringify(payload.body),
      }),
    onSuccess: (res) => {
      toast.success("Converted to case");
      qc.invalidateQueries({ queryKey: ["intakes"] });
      router.push(`/app/cases/${res.case_id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const advocates = (staff?.results || []).filter((u) =>
    ["firm_admin", "junior", "super_admin"].includes(u.role)
  );

  if (isLoading) return <PageLoader />;

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>New enquiry / engagement</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-2 sm:grid-cols-2"
            onSubmit={form.handleSubmit((v) =>
              createMut.mutate({
                ...v,
                category: v.category ? Number(v.category) : null,
                assigned_advocate: v.assigned_advocate ? Number(v.assigned_advocate) : null,
                expected_fee: v.expected_fee || null,
              })
            )}
          >
            <div className="sm:col-span-2">
              <Label>Prospective client</Label>
              <Input {...form.register("prospective_name", { required: true })} />
            </div>
            <div>
              <Label>Phone</Label>
              <Input {...form.register("phone")} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...form.register("email")} />
            </div>
            <div className="sm:col-span-2">
              <Label>Opposing party</Label>
              <Input {...form.register("opposing_party")} />
            </div>
            <div>
              <Label>Category</Label>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={(categories?.results || []).map((c) => ({
                      value: String(c.id),
                      label: c.name,
                    }))}
                    placeholder="Optional"
                  />
                )}
              />
            </div>
            <div>
              <Label>Advocate</Label>
              <Controller
                control={form.control}
                name="assigned_advocate"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={advocates.map((u) => ({
                      value: String(u.id),
                      label: `${u.first_name} ${u.last_name}`.trim() || u.username,
                    }))}
                    placeholder="Optional"
                  />
                )}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Matter summary</Label>
              <Textarea {...form.register("matter_summary")} />
            </div>
            <div className="sm:col-span-2">
              <Label>Consultation notes</Label>
              <Textarea {...form.register("consultation_notes")} />
            </div>
            <div>
              <Label>Expected fee (PKR)</Label>
              <Input type="number" step="0.01" {...form.register("expected_fee")} />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={createMut.isPending}>
                Save intake
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(data?.results || []).map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => {
                setSelected(row);
                convertForm.setValue("title", `${row.prospective_name} matter`);
                if (row.category) convertForm.setValue("category", String(row.category));
                if (row.assigned_advocate)
                  convertForm.setValue("assigned_advocate", String(row.assigned_advocate));
              }}
              className="w-full rounded border border-border px-2.5 py-2 text-left hover:bg-muted/40"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold">{row.prospective_name}</span>
                <Badge tone="muted">{row.status}</Badge>
                <Badge tone={row.conflict_result === "clear" ? "default" : "muted"}>
                  {row.conflict_result}
                </Badge>
                {row.converted_case ? (
                  <Link
                    href={`/app/cases/${row.converted_case}`}
                    className="text-2xs text-primary"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Case #{row.converted_case}
                  </Link>
                ) : null}
              </div>
              <p className="mt-1 text-2xs text-muted-foreground line-clamp-2">
                {row.matter_summary || row.opposing_party || "—"}
              </p>
            </button>
          ))}
          {!data?.results?.length && (
            <p className="text-xs text-muted-foreground">No intakes yet.</p>
          )}
        </CardContent>
      </Card>

      {selected && !selected.converted_case && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              Convert · {selected.prospective_name}
              <Button
                size="sm"
                variant="outline"
                className="ml-2"
                onClick={() => conflictMut.mutate(selected.id)}
              >
                Re-run conflict check
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!!selected.conflict_hits?.length && (
              <div className="rounded border border-border bg-muted/30 px-2.5 py-2 text-xs">
                <p className="font-medium">Possible related matters</p>
                {selected.conflict_hits.map((h) => (
                  <Link
                    key={h.case_id}
                    href={`/app/cases/${h.case_id}`}
                    className="mt-1 block text-primary hover:underline"
                  >
                    #{h.case_id} {h.title} ({h.match})
                  </Link>
                ))}
              </div>
            )}
            <form
              className="grid gap-2 sm:grid-cols-3"
              onSubmit={convertForm.handleSubmit((v) =>
                convertMut.mutate({
                  id: selected.id,
                  body: {
                    title: v.title,
                    category: Number(v.category),
                    province: Number(v.province),
                    district: Number(v.district),
                    court_level: Number(v.court_level),
                    court: Number(v.court),
                    current_stage: Number(v.current_stage),
                    side_represented: v.side_represented,
                    assigned_advocate: Number(v.assigned_advocate),
                    create_client: true,
                  },
                })
              )}
            >
              <div className="sm:col-span-3">
                <Label>Case title</Label>
                <Input {...convertForm.register("title", { required: true })} />
              </div>
              <div>
                <Label>Category</Label>
                <Controller
                  control={convertForm.control}
                  name="category"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(categories?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  )}
                />
              </div>
              <div>
                <Label>Province</Label>
                <Controller
                  control={convertForm.control}
                  name="province"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(provinces?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  )}
                />
              </div>
              <div>
                <Label>District</Label>
                <Controller
                  control={convertForm.control}
                  name="district"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(districts?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  )}
                />
              </div>
              <div>
                <Label>Court level</Label>
                <Controller
                  control={convertForm.control}
                  name="court_level"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(courtLevels?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  )}
                />
              </div>
              <div>
                <Label>Court</Label>
                <Controller
                  control={convertForm.control}
                  name="court"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(courts?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  )}
                />
              </div>
              <div>
                <Label>Stage</Label>
                <Controller
                  control={convertForm.control}
                  name="current_stage"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(stages?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  )}
                />
              </div>
              <div>
                <Label>Side</Label>
                <Input {...convertForm.register("side_represented", { required: true })} />
              </div>
              <div>
                <Label>Advocate</Label>
                <Controller
                  control={convertForm.control}
                  name="assigned_advocate"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={advocates.map((u) => ({
                        value: String(u.id),
                        label: `${u.first_name} ${u.last_name}`.trim() || u.username,
                      }))}
                    />
                  )}
                />
              </div>
              <div className="sm:col-span-3">
                <Button type="submit" disabled={convertMut.isPending}>
                  Convert to case register
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
