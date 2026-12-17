"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemedSelect } from "@/components/ui/themed-select";
import { PageLoader } from "@/components/ui/page-loader";

type StaffUser = {
  id: number;
  username: string;
  email: string;
  role: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  firm?: number | null;
  firm_name?: string | null;
  phone?: string;
  permission_codes?: string[];
  permissions?: string[];
};

type PermItem = { code: string; label: string; group: string };

export default function StaffPage() {
  const { user } = useAuth();
  const isSuper = user?.role === "super_admin";
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [permDraft, setPermDraft] = useState<string[]>([]);
  const [firmFilter, setFirmFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["staff", firmFilter],
    queryFn: () =>
      api<{ results: StaffUser[] }>(
        firmFilter ? `/api/auth/staff/?firm=${firmFilter}` : "/api/auth/staff/"
      ),
  });

  const { data: firms } = useQuery({
    queryKey: ["firms"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>("/api/tenancy/firms/"),
    enabled: isSuper,
  });

  const { data: permMeta } = useQuery({
    queryKey: ["permission-catalog"],
    queryFn: () =>
      api<{
        catalog: PermItem[];
        role_defaults: Record<string, string[]>;
      }>("/api/auth/permissions/"),
    enabled: isSuper,
  });

  const form = useForm({
    defaultValues: {
      username: "",
      email: "",
      password: "",
      first_name: "",
      last_name: "",
      role: "junior",
      firm: "",
      must_change_password: true,
    },
  });

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/auth/staff/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("User created with role defaults");
      form.reset({ role: "junior", must_change_password: true, firm: firmFilter });
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const savePerms = useMutation({
    mutationFn: (payload: { id: number; permission_codes: string[]; is_active?: boolean; role?: string }) =>
      api(`/api/auth/users/${payload.id}/permissions/`, {
        method: "PUT",
        body: JSON.stringify({
          permission_codes: payload.permission_codes,
          is_active: payload.is_active,
          role: payload.role,
        }),
      }),
    onSuccess: () => {
      toast.success("Permissions updated");
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetPerms = useMutation({
    mutationFn: (id: number) =>
      api(`/api/auth/users/${id}/permissions/`, { method: "POST", body: "{}" }),
    onSuccess: (u: StaffUser) => {
      toast.success("Reset to role defaults");
      setPermDraft(u.permissions || u.permission_codes || []);
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const selected = useMemo(
    () => (data?.results || []).find((u) => u.id === selectedId) || null,
    [data, selectedId]
  );

  function openUser(u: StaffUser) {
    setSelectedId(u.id);
    setPermDraft(u.permissions || u.permission_codes || []);
  }

  function togglePerm(code: string) {
    setPermDraft((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  if (isLoading) return <PageLoader label="Loading users…" />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {isSuper ? "User management" : "Staff"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isSuper
            ? "Create users, assign roles, and grant or revoke dashboard permissions."
            : "Manage advocates and clerks for your firm."}
        </p>
      </div>

      {isSuper && (
        <div className="max-w-sm">
          <ThemedSelect
            value={firmFilter}
            onChange={setFirmFilter}
            placeholder="All firms"
            options={[
              { value: "", label: "All firms" },
              ...(firms?.results || []).map((f) => ({
                value: String(f.id),
                label: f.name,
              })),
            ]}
          />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>{isSuper ? "All users" : "Staff list"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data?.results || []).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => openUser(u)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                  selectedId === u.id
                    ? "border-primary bg-primary-light"
                    : "border-border hover:bg-primary-light/60"
                }`}
              >
                <div>
                  <p className="text-sm font-medium">
                    {u.first_name || u.username} {u.last_name}
                  </p>
                  <p className="text-[12px] text-muted-foreground">{u.email}</p>
                  {u.firm_name && (
                    <p className="text-[11px] text-muted-foreground">{u.firm_name}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge>{u.role.replace("_", " ")}</Badge>
                  <Badge tone={u.is_active ? "success" : "danger"}>
                    {u.is_active ? "Active" : "Disabled"}
                  </Badge>
                </div>
              </button>
            ))}
            {!data?.results?.length && (
              <p className="text-sm text-muted-foreground">No users found.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Add user</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-2 sm:grid-cols-2"
                onSubmit={form.handleSubmit((v) => {
                  const body: Record<string, unknown> = { ...v };
                  if (isSuper) {
                    if (!v.firm) {
                      toast.error("Select a firm");
                      return;
                    }
                    body.firm = Number(v.firm);
                  } else {
                    delete body.firm;
                  }
                  create.mutate(body);
                })}
              >
                <div>
                  <Label>First name</Label>
                  <Input {...form.register("first_name", { required: true })} />
                </div>
                <div>
                  <Label>Last name</Label>
                  <Input {...form.register("last_name")} />
                </div>
                <div>
                  <Label>Username</Label>
                  <Input {...form.register("username", { required: true })} />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" {...form.register("email", { required: true })} />
                </div>
                <div>
                  <Label>Password</Label>
                  <Input type="password" {...form.register("password", { required: true })} />
                </div>
                <div>
                  <Label>Role</Label>
                  <ThemedSelect
                    value={form.watch("role")}
                    onChange={(v) => form.setValue("role", v, { shouldValidate: true })}
                    options={[
                      { value: "firm_admin", label: "Firm admin" },
                      { value: "junior", label: "Junior advocate" },
                      { value: "munshi", label: "Munshi / clerk" },
                    ]}
                  />
                </div>
                {isSuper && (
                  <div className="sm:col-span-2">
                    <Label>Firm</Label>
                    <ThemedSelect
                      value={form.watch("firm")}
                      onChange={(v) => form.setValue("firm", v, { shouldValidate: true })}
                      placeholder="Select firm"
                      options={[
                        { value: "", label: "Select firm" },
                        ...(firms?.results || []).map((f) => ({
                          value: String(f.id),
                          label: f.name,
                        })),
                      ]}
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <Button type="submit">Create with default permissions</Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {isSuper && selected && (
            <Card>
              <CardHeader>
                <CardTitle>
                  Permissions · {selected.first_name || selected.username}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-[12px] text-muted-foreground">
                  Role defaults are pre-checked for new firm users. You can grant or revoke any
                  dashboard module below.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(permMeta?.catalog || []).map((p) => (
                    <label
                      key={p.code}
                      className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={permDraft.includes(p.code)}
                        onChange={() => togglePerm(p.code)}
                        className="accent-[var(--primary)]"
                      />
                      <span>
                        <span className="font-medium">{p.label}</span>
                        <span className="ml-1 text-[11px] text-muted-foreground">{p.group}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    onClick={() =>
                      savePerms.mutate({
                        id: selected.id,
                        permission_codes: permDraft,
                        is_active: selected.is_active,
                        role: selected.role,
                      })
                    }
                  >
                    Save permissions
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => resetPerms.mutate(selected.id)}
                  >
                    Reset to role defaults
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      savePerms.mutate({
                        id: selected.id,
                        permission_codes: permDraft,
                        is_active: !selected.is_active,
                        role: selected.role,
                      })
                    }
                  >
                    {selected.is_active ? "Disable user" : "Enable user"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
