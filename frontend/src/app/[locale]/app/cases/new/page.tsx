"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemedSelect } from "@/components/ui/themed-select";
import { ThemedDateField } from "@/components/ui/themed-date";
import { PageLoader } from "@/components/ui/page-loader";

type Opt = { id: number; name: string; is_criminal?: boolean; code?: string };

type FormValues = {
  title: string;
  case_number: string;
  year: number;
  category: string;
  province: string;
  district: string;
  court_level: string;
  court: string;
  side_represented: string;
  assigned_advocate: string;
  current_stage: string;
  next_hearing_date: string;
  date_awaited: boolean;
  party_our: string;
  party_opp: string;
  fir_number: string;
  police_station: string;
  sections_of_law: string;
  subject: string;
  office_file_number: string;
  judge_bench: string;
  court_room: string;
};

export default function NewCasePage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      title: "",
      case_number: "",
      year: new Date().getFullYear(),
      category: "",
      province: "",
      district: "",
      court_level: "",
      court: "",
      side_represented: "Plaintiff",
      assigned_advocate: String(user?.id || ""),
      current_stage: "",
      next_hearing_date: "",
      date_awaited: false,
      party_our: "",
      party_opp: "",
      fir_number: "",
      police_station: "",
      sections_of_law: "",
      subject: "",
      office_file_number: "",
      judge_bench: "",
      court_room: "",
    },
  });

  const categoryId = watch("category");
  const provinceId = watch("province");
  const courtLevelId = watch("court_level");
  const dateAwaited = watch("date_awaited");

  const { data: categories, isLoading: loadingCats } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<{ results: Opt[] }>("/api/masterdata/categories/?page_size=100"),
  });
  const { data: provinces, isLoading: loadingProv } = useQuery({
    queryKey: ["provinces"],
    queryFn: () => api<{ results: Opt[] }>("/api/masterdata/provinces/?page_size=100"),
  });
  const { data: districts } = useQuery({
    queryKey: ["districts", provinceId],
    queryFn: () =>
      api<{ results: Opt[] }>(`/api/masterdata/districts/?province=${provinceId}&page_size=100`),
    enabled: !!provinceId,
  });
  const { data: levels } = useQuery({
    queryKey: ["court-levels"],
    queryFn: () => api<{ results: Opt[] }>("/api/masterdata/court-levels/?page_size=100"),
  });
  const { data: courts } = useQuery({
    queryKey: ["courts", provinceId, courtLevelId],
    queryFn: () => {
      const q = new URLSearchParams({ page_size: "100" });
      if (provinceId) q.set("province", provinceId);
      if (courtLevelId) q.set("court_level", courtLevelId);
      return api<{ results: Opt[] }>(`/api/masterdata/courts/?${q.toString()}`);
    },
    enabled: !!provinceId,
  });
  const { data: stages } = useQuery({
    queryKey: ["stages", categoryId],
    queryFn: () =>
      api<{ results: Opt[] }>(`/api/masterdata/stages/?category=${categoryId}&page_size=100`),
    enabled: !!categoryId,
  });
  const { data: staff } = useQuery({
    queryKey: ["staff"],
    queryFn: () =>
      api<{ results: { id: number; username: string; first_name: string; last_name?: string }[] }>(
        "/api/auth/staff/?page_size=100"
      ),
  });

  useEffect(() => {
    const punjab = provinces?.results?.find((p) => p.name === "Punjab" || p.code === "PB");
    if (punjab && !provinceId) setValue("province", String(punjab.id));
  }, [provinces, provinceId, setValue]);

  const selectedCat = categories?.results?.find((c) => String(c.id) === String(categoryId));
  const mastersLoading = loadingCats || loadingProv;

  async function onSubmit(values: FormValues) {
    try {
      const parties = [];
      if (values.party_our) parties.push({ side: "our", name: values.party_our, role: "Plaintiff" });
      if (values.party_opp)
        parties.push({ side: "opposite", name: values.party_opp, role: "Defendant" });
      const payload = {
        title: values.title,
        case_number: values.case_number || "",
        year: Number(values.year) || null,
        category: Number(values.category),
        province: Number(values.province),
        district: Number(values.district),
        court_level: Number(values.court_level),
        court: Number(values.court),
        side_represented: values.side_represented,
        assigned_advocate: Number(values.assigned_advocate),
        current_stage: Number(values.current_stage),
        next_hearing_date: values.date_awaited ? null : values.next_hearing_date || null,
        date_awaited: !!values.date_awaited,
        subject: values.subject || "",
        fir_number: values.fir_number || "",
        police_station: values.police_station || "",
        sections_of_law: values.sections_of_law || "",
        office_file_number: values.office_file_number || "",
        judge_bench: values.judge_bench || "",
        court_room: values.court_room || "",
        parties,
      };
      const res = await api<{ id: number; duplicate_warnings?: { title: string }[] }>("/api/cases/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.duplicate_warnings?.length) {
        toast.warning(`Possible duplicate: ${res.duplicate_warnings[0].title}`);
      } else {
        toast.success("Case registered");
      }
      router.push(`/app/cases/${res.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create case");
    }
  }

  if (mastersLoading) return <PageLoader label="Loading court master lists…" />;

  const toOpts = (rows?: Opt[]) =>
    (rows || []).map((r) => ({ value: String(r.id), label: r.name }));

  const staffOpts = (staff?.results || []).map((s) => ({
    value: String(s.id),
    label: [s.first_name, s.last_name].filter(Boolean).join(" ") || s.username,
  }));
  if (!staffOpts.length && user?.id) {
    staffOpts.push({
      value: String(user.id),
      label: user.first_name || user.username,
    });
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CardTitle className="text-lg">Register case</CardTitle>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Required fields first — complete FIR, judge and remarks whenever ready.
          </p>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="md:col-span-2 xl:col-span-3">
            <Label>Case title *</Label>
            <Input {...register("title", { required: true })} placeholder="A vs B" />
          </div>

          <div>
            <Label>Case number</Label>
            <Input {...register("case_number")} placeholder="e.g. CS-124" />
          </div>
          <div>
            <Label>Year</Label>
            <Input type="number" {...register("year")} />
          </div>
          <div>
            <Label>Office file no.</Label>
            <Input {...register("office_file_number")} placeholder="Internal file #" />
          </div>

          <div>
            <Label>Category *</Label>
            <Controller
              control={control}
              name="category"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v);
                    setValue("current_stage", "");
                  }}
                  options={toOpts(categories?.results)}
                  placeholder="Select category"
                />
              )}
            />
          </div>
          <div>
            <Label>Stage *</Label>
            <Controller
              control={control}
              name="current_stage"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={toOpts(stages?.results)}
                  placeholder={categoryId ? "Select stage" : "Pick category first"}
                  disabled={!categoryId}
                />
              )}
            />
          </div>
          <div>
            <Label>Side we represent *</Label>
            <Controller
              control={control}
              name="side_represented"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "Plaintiff", label: "Plaintiff" },
                    { value: "Defendant", label: "Defendant" },
                    { value: "Petitioner", label: "Petitioner" },
                    { value: "Respondent", label: "Respondent" },
                    { value: "Appellant", label: "Appellant" },
                    { value: "Accused", label: "Accused" },
                    { value: "Complainant", label: "Complainant" },
                  ]}
                />
              )}
            />
          </div>

          <div>
            <Label>Province *</Label>
            <Controller
              control={control}
              name="province"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v);
                    setValue("district", "");
                    setValue("court", "");
                  }}
                  options={toOpts(provinces?.results)}
                  placeholder="Select province"
                />
              )}
            />
          </div>
          <div>
            <Label>District *</Label>
            <Controller
              control={control}
              name="district"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={toOpts(districts?.results)}
                  placeholder={provinceId ? "Select district" : "Pick province first"}
                  disabled={!provinceId}
                  searchable
                />
              )}
            />
          </div>
          <div>
            <Label>Court level *</Label>
            <Controller
              control={control}
              name="court_level"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={(v) => {
                    field.onChange(v);
                    setValue("court", "");
                  }}
                  options={toOpts(levels?.results)}
                  placeholder="Select court level"
                />
              )}
            />
          </div>

          <div className="md:col-span-2 xl:col-span-1">
            <Label>Court *</Label>
            <Controller
              control={control}
              name="court"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={toOpts(courts?.results)}
                  placeholder={provinceId ? "Select court" : "Pick province first"}
                  disabled={!provinceId}
                  searchable
                />
              )}
            />
          </div>
          <div>
            <Label>Judge / bench</Label>
            <Input {...register("judge_bench")} placeholder="Optional" />
          </div>
          <div>
            <Label>Court room</Label>
            <Input {...register("court_room")} placeholder="Optional" />
          </div>

          <div>
            <Label>Assigned advocate *</Label>
            <Controller
              control={control}
              name="assigned_advocate"
              rules={{ required: true }}
              render={({ field }) => (
                <ThemedSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={staffOpts}
                  placeholder="Select advocate"
                />
              )}
            />
          </div>
          <div>
            <Label>Next hearing date *</Label>
            <Controller
              control={control}
              name="next_hearing_date"
              render={({ field }) => (
                <ThemedDateField
                  value={field.value}
                  onChange={field.onChange}
                  disabled={dateAwaited}
                  placeholder="DD MMM YYYY"
                />
              )}
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-[13px]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[color:var(--primary)]"
                {...register("date_awaited")}
                onChange={(e) => {
                  setValue("date_awaited", e.target.checked);
                  if (e.target.checked) setValue("next_hearing_date", "");
                }}
              />
              Date awaited
            </label>
          </div>

          <div>
            <Label>Our party name *</Label>
            <Input {...register("party_our", { required: true })} />
          </div>
          <div>
            <Label>Opposite party *</Label>
            <Input {...register("party_opp", { required: true })} />
          </div>
          <div className="hidden xl:block" />

          {selectedCat?.is_criminal && (
            <>
              <div>
                <Label>FIR number</Label>
                <Input {...register("fir_number")} />
              </div>
              <div>
                <Label>Police station</Label>
                <Input {...register("police_station")} />
              </div>
              <div>
                <Label>Sections of law</Label>
                <Input {...register("sections_of_law")} placeholder="e.g. 302/34 PPC" />
              </div>
            </>
          )}

          <div className="md:col-span-2 xl:col-span-3">
            <Label>Brief facts / subject</Label>
            <Textarea {...register("subject")} placeholder="Short facts (English or Urdu)" />
          </div>

          <div className="md:col-span-2 xl:col-span-3 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Register case"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
