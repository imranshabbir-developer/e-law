"use client";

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
import { ThemedDateField } from "@/components/ui/themed-date";
import { PageLoader } from "@/components/ui/page-loader";
import { formatDate } from "@/lib/utils";

type Task = {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date?: string;
  assignee_name?: string;
  case_title?: string;
  assignee?: number;
  case?: number;
};

const COLUMNS = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Done" },
] as const;

export default function TasksPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => api<{ results: Task[] }>("/api/tasks/?page_size=100"),
  });
  const { data: staff } = useQuery({
    queryKey: ["staff-advocates"],
    queryFn: () =>
      api<{ results: { id: number; first_name: string; last_name: string; username: string }[] }>(
        "/api/auth/staff/?page_size=100"
      ),
  });
  const { data: cases } = useQuery({
    queryKey: ["cases-mini"],
    queryFn: () =>
      api<{ results: { id: number; title: string }[] }>("/api/cases/?page_size=100"),
  });

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      priority: "normal",
      due_date: "",
      assignee: "",
      case: "",
    },
  });

  const createMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/tasks/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Task created");
      form.reset();
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const patchMut = useMutation({
    mutationFn: (payload: { id: number; status: string }) =>
      api(`/api/tasks/${payload.id}/`, {
        method: "PATCH",
        body: JSON.stringify({ status: payload.status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;
  const tasks = data?.results || [];

  return (
    <div className="space-y-3">
      <Card>
        <CardHeader>
          <CardTitle>New task</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-2 sm:grid-cols-3"
            onSubmit={form.handleSubmit((v) =>
              createMut.mutate({
                title: v.title,
                description: v.description,
                priority: v.priority,
                due_date: v.due_date || null,
                assignee: v.assignee ? Number(v.assignee) : null,
                case: v.case ? Number(v.case) : null,
              })
            )}
          >
            <div className="sm:col-span-2">
              <Label>Title</Label>
              <Input {...form.register("title", { required: true })} />
            </div>
            <div>
              <Label>Priority</Label>
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "low", label: "Low" },
                      { value: "normal", label: "Normal" },
                      { value: "high", label: "High" },
                      { value: "urgent", label: "Urgent" },
                    ]}
                  />
                )}
              />
            </div>
            <div className="sm:col-span-3">
              <Label>Description</Label>
              <Textarea {...form.register("description")} />
            </div>
            <div>
              <Label>Due</Label>
              <Controller
                control={form.control}
                name="due_date"
                render={({ field }) => (
                  <ThemedDateField value={field.value} onChange={field.onChange} />
                )}
              />
            </div>
            <div>
              <Label>Assignee</Label>
              <Controller
                control={form.control}
                name="assignee"
                render={({ field }) => (
                  <ThemedSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={(staff?.results || []).map((u) => ({
                      value: String(u.id),
                      label: `${u.first_name} ${u.last_name}`.trim() || u.username,
                    }))}
                    placeholder="Optional"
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
            <div className="sm:col-span-3">
              <Button type="submit">Add task</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <Card key={col.id}>
            <CardHeader>
              <CardTitle>
                {col.label}{" "}
                <span className="text-muted-foreground">
                  ({tasks.filter((t) => t.status === col.id).length})
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks
                .filter((t) => t.status === col.id)
                .map((t) => (
                  <div key={t.id} className="rounded border border-border px-2.5 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold">{t.title}</span>
                      <Badge tone="muted">{t.priority}</Badge>
                    </div>
                    {t.description && (
                      <p className="mt-1 text-muted-foreground line-clamp-2">{t.description}</p>
                    )}
                    <p className="mt-1 text-2xs text-muted-foreground">
                      {t.assignee_name || "Unassigned"}
                      {t.due_date ? ` · due ${formatDate(t.due_date)}` : ""}
                      {t.case_title ? ` · ${t.case_title}` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {COLUMNS.filter((c) => c.id !== t.status).map((c) => (
                        <Button
                          key={c.id}
                          size="sm"
                          variant="outline"
                          onClick={() => patchMut.mutate({ id: t.id, status: c.id })}
                        >
                          → {c.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
