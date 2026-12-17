"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemedSelect } from "@/components/ui/themed-select";

export default function ClientsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"accounts" | "users">("accounts");
  const { data: accounts } = useQuery({
    queryKey: ["client-accounts"],
    queryFn: () => api<{ results: { id: number; name: string; account_type: string; phone: string; is_active: boolean }[] }>("/api/clients/accounts/"),
  });
  const { data: users } = useQuery({
    queryKey: ["client-users"],
    queryFn: () => api<{ results: { id: number; username: string; email: string; client_account: number; is_active: boolean; access_scope: string }[] }>("/api/clients/users/"),
  });

  const accountForm = useForm({
    defaultValues: { name: "", account_type: "individual", phone: "", cnic_or_ntn: "" },
  });
  const userForm = useForm({
    defaultValues: {
      client_account: "",
      username: "",
      email: "",
      password: "",
      first_name: "",
      access_scope: "all",
    },
  });

  const createAccount = useMutation({
    mutationFn: (body: Record<string, string>) =>
      api("/api/clients/accounts/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Client account created");
      accountForm.reset();
      qc.invalidateQueries({ queryKey: ["client-accounts"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createUser = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/clients/users/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Client login created");
      userForm.reset();
      qc.invalidateQueries({ queryKey: ["client-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        <Button size="sm" variant={tab === "accounts" ? "default" : "outline"} onClick={() => setTab("accounts")}>
          Accounts
        </Button>
        <Button size="sm" variant={tab === "users" ? "default" : "outline"} onClick={() => setTab("users")}>
          Logins
        </Button>
      </div>

      {tab === "accounts" ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Client accounts</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(accounts?.results || []).map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded border border-border px-2 py-1.5 text-xs">
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-2xs text-muted-foreground">{a.account_type} · {a.phone || "—"}</p>
                  </div>
                  <Badge tone={a.is_active ? "success" : "muted"}>{a.is_active ? "Active" : "Off"}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Add account</CardTitle></CardHeader>
            <CardContent>
              <form className="space-y-2" onSubmit={accountForm.handleSubmit((v) => createAccount.mutate(v))}>
                <div><Label>Name</Label><Input {...accountForm.register("name", { required: true })} /></div>
                <div>
                  <Label>Type</Label>
                  <ThemedSelect
                    value={accountForm.watch("account_type")}
                    onChange={(v) => accountForm.setValue("account_type", v)}
                    options={[
                      { value: "individual", label: "Individual" },
                      { value: "company", label: "Company" },
                    ]}
                  />
                </div>
                <div><Label>Phone</Label><Input {...accountForm.register("phone")} /></div>
                <div><Label>CNIC / NTN</Label><Input {...accountForm.register("cnic_or_ntn")} /></div>
                <Button type="submit">Create</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Client logins</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(users?.results || []).map((u) => (
                <div key={u.id} className="flex items-center justify-between rounded border border-border px-2 py-1.5 text-xs">
                  <div>
                    <p className="font-medium">{u.username}</p>
                    <p className="text-2xs text-muted-foreground">{u.email} · {u.access_scope}</p>
                  </div>
                  <Badge tone={u.is_active ? "success" : "danger"}>{u.is_active ? "Active" : "Disabled"}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Issue login</CardTitle></CardHeader>
            <CardContent>
              <form
                className="space-y-2"
                onSubmit={userForm.handleSubmit((v) =>
                  createUser.mutate({ ...v, client_account: Number(v.client_account) })
                )}
              >
                <div>
                  <Label>Client account</Label>
                  <ThemedSelect
                    value={userForm.watch("client_account")}
                    onChange={(v) => userForm.setValue("client_account", v, { shouldValidate: true })}
                    placeholder="Select"
                    options={[
                      { value: "", label: "Select" },
                      ...(accounts?.results || []).map((a) => ({
                        value: String(a.id),
                        label: a.name,
                      })),
                    ]}
                  />
                </div>
                <div><Label>First name</Label><Input {...userForm.register("first_name", { required: true })} /></div>
                <div><Label>Username</Label><Input {...userForm.register("username", { required: true })} /></div>
                <div><Label>Email</Label><Input type="email" {...userForm.register("email", { required: true })} /></div>
                <div><Label>Password</Label><Input type="password" {...userForm.register("password", { required: true })} /></div>
                <div>
                  <Label>Access</Label>
                  <ThemedSelect
                    value={userForm.watch("access_scope")}
                    onChange={(v) => userForm.setValue("access_scope", v)}
                    options={[
                      { value: "all", label: "All company cases" },
                      { value: "selected", label: "Selected cases" },
                    ]}
                  />
                </div>
                <Button type="submit">Create login</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
