"use client";

import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
  const { user, updatePassword } = useAuth();
  const params = useSearchParams();
  const force = params.get("force") === "1";
  const form = useForm({
    defaultValues: { current_password: "", new_password: "", confirm: "" },
  });

  async function onSubmit(values: { current_password: string; new_password: string; confirm: string }) {
    if (values.new_password !== values.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    try {
      await updatePassword({
        current_password: force ? undefined : values.current_password,
        new_password: values.new_password,
      });
      toast.success("Password updated");
      form.reset();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="grid max-w-2xl gap-3">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-xs">
          <p>
            <span className="text-muted-foreground">Name:</span> {user?.first_name} {user?.last_name}
          </p>
          <p>
            <span className="text-muted-foreground">Username:</span> {user?.username}
          </p>
          <p>
            <span className="text-muted-foreground">Email:</span> {user?.email}
          </p>
          <p>
            <span className="text-muted-foreground">Firm:</span> {user?.firm_name || "—"}
          </p>
          <Badge>{user?.role}</Badge>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{force ? "Change password (required)" : "Change password"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-2" onSubmit={form.handleSubmit(onSubmit)}>
            {!force && (
              <div>
                <Label>Current password</Label>
                <Input type="password" {...form.register("current_password")} />
              </div>
            )}
            <div>
              <Label>New password</Label>
              <Input type="password" {...form.register("new_password", { required: true, minLength: 8 })} />
            </div>
            <div>
              <Label>Confirm</Label>
              <Input type="password" {...form.register("confirm", { required: true })} />
            </div>
            <Button type="submit">Update password</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
