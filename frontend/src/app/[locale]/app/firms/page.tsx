"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function FirmsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["firms"],
    queryFn: () =>
      api<{ results: { id: number; name: string; status: string; plan: string; user_count?: number; case_count?: number }[] }>(
        "/api/tenancy/firms/"
      ),
  });
  const form = useForm({ defaultValues: { name: "", phone: "", address: "" } });
  const create = useMutation({
    mutationFn: (body: Record<string, string>) =>
      api("/api/tenancy/firms/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Firm created");
      form.reset();
      qc.invalidateQueries({ queryKey: ["firms"] });
    },
  });
  const toggle = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      api(`/api/tenancy/firms/${id}/status/`, { method: "POST", body: JSON.stringify({ action }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["firms"] }),
  });

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Firms</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(data?.results || []).map((f) => (
            <div key={f.id} className="flex items-center justify-between rounded border border-border px-2 py-1.5 text-xs">
              <div>
                <p className="font-medium">{f.name}</p>
                <p className="text-2xs text-muted-foreground">
                  {f.plan} · {f.user_count ?? 0} users · {f.case_count ?? 0} cases
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge tone={f.status === "active" ? "success" : "danger"}>{f.status}</Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toggle.mutate({ id: f.id, action: f.status === "active" ? "suspend" : "activate" })
                  }
                >
                  {f.status === "active" ? "Suspend" : "Activate"}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Create firm</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-2" onSubmit={form.handleSubmit((v) => create.mutate(v))}>
            <div><Label>Name</Label><Input {...form.register("name", { required: true })} /></div>
            <div><Label>Phone</Label><Input {...form.register("phone")} /></div>
            <div><Label>Address</Label><Input {...form.register("address")} /></div>
            <Button type="submit">Create</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
