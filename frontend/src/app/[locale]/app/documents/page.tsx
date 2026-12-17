"use client";

import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { api, apiForm } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemedSelect } from "@/components/ui/themed-select";
import { PageLoader } from "@/components/ui/page-loader";
import { formatDate } from "@/lib/utils";

type Doc = {
  id: number;
  title: string;
  category: string;
  visibility: string;
  case_title?: string;
  file_url?: string;
  uploaded_by_name?: string;
  created_at: string;
};

export default function DocumentsPage() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () => api<{ results: Doc[] }>("/api/documents/?page_size=50"),
  });
  const { data: cases } = useQuery({
    queryKey: ["cases-mini"],
    queryFn: () =>
      api<{ results: { id: number; title: string }[] }>("/api/cases/?page_size=100"),
  });
  const { data: clients } = useQuery({
    queryKey: ["client-accounts"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>("/api/clients/accounts/?page_size=100"),
  });

  const form = useForm({
    defaultValues: {
      title: "",
      category: "",
      visibility: "firm",
      case: "",
      client_account: "",
      notes: "",
    },
  });

  const uploadMut = useMutation({
    mutationFn: async (v: {
      title: string;
      category: string;
      visibility: string;
      case: string;
      client_account: string;
      notes: string;
    }) => {
      const file = fileRef.current?.files?.[0];
      if (!file) throw new Error("Choose a file");
      const fd = new FormData();
      fd.append("title", v.title);
      fd.append("category", v.category);
      fd.append("visibility", v.visibility);
      fd.append("notes", v.notes);
      fd.append("file", file);
      if (v.case) fd.append("case", v.case);
      if (v.client_account) fd.append("client_account", v.client_account);
      return apiForm("/api/documents/", fd);
    },
    onSuccess: () => {
      toast.success("Document uploaded");
      form.reset({ title: "", category: "", visibility: "firm", case: "", client_account: "", notes: "" });
      if (fileRef.current) fileRef.current.value = "";
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api(`/api/documents/${id}/`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Upload</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-2"
            onSubmit={form.handleSubmit((v) => uploadMut.mutate(v))}
          >
            <div>
              <Label>Title</Label>
              <Input {...form.register("title", { required: true })} />
            </div>
            <div>
              <Label>File</Label>
              <Input ref={fileRef} type="file" required />
            </div>
            <div>
              <Label>Category</Label>
              <Input placeholder="Petition, vakalatnama…" {...form.register("category")} />
            </div>
            <div>
              <Label>Visibility</Label>
              <Controller
                control={form.control}
                name="visibility"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "firm", label: "Firm staff" },
                      { value: "internal", label: "Internal (advocates/admin)" },
                      { value: "client", label: "Shared with client" },
                    ]}
                  />
                )}
              />
            </div>
            <div>
              <Label>Case</Label>
              <Controller
                control={form.control}
                name="case"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={(cases?.results || []).map((c) => ({
                      value: String(c.id),
                      label: c.title,
                    }))}
                    placeholder="Optional"
                  />
                )}
              />
            </div>
            <div>
              <Label>Client account</Label>
              <Controller
                control={form.control}
                name="client_account"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={(clients?.results || []).map((c) => ({
                      value: String(c.id),
                      label: c.name,
                    }))}
                    placeholder="Optional"
                  />
                )}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea {...form.register("notes")} />
            </div>
            <Button type="submit" disabled={uploadMut.isPending}>
              Upload
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vault</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(data?.results || []).map((d) => (
            <div key={d.id} className="rounded border border-border px-2.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold">{d.title}</span>
                <Badge tone="muted">{d.visibility}</Badge>
                {d.category && <Badge>{d.category}</Badge>}
              </div>
              <p className="mt-1 text-muted-foreground">
                {d.case_title || "No case"} · {d.uploaded_by_name || "—"} ·{" "}
                {formatDate(d.created_at.slice(0, 10))}
              </p>
              <div className="mt-1.5 flex gap-2">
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
                <button
                  type="button"
                  className="text-destructive hover:underline"
                  onClick={() => deleteMut.mutate(d.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {!data?.results?.length && (
            <p className="text-xs text-muted-foreground">No documents yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
