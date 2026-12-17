"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/auth-context";
import { AuthShell } from "@/components/marketing/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  login: z.string().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
});

type Form = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  async function onSubmit(values: Form) {
    try {
      const user = await login(values.login, values.password);
      toast.success("Welcome back");
      router.push(user.role === "client" ? "/app/portal" : "/app");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Login failed");
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in with your firm username or email to open your diary.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="login" className="text-xs text-muted-foreground">
            Username or email
          </Label>
          <Input
            id="login"
            className="h-10 text-sm"
            autoComplete="username"
            placeholder="e.g. chambers_admin"
            {...register("login")}
          />
          {errors.login && <p className="mt-1 text-xs text-destructive">{errors.login.message}</p>}
        </div>
        <div>
          <Label htmlFor="password" className="text-xs text-muted-foreground">
            Password
          </Label>
          <Input
            id="password"
            type="password"
            className="h-10 text-sm"
            autoComplete="current-password"
            {...register("password")}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>
        <Button type="submit" className="h-10 w-full text-sm" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Login to dashboard"}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        New firm?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create a free account
        </Link>
      </p>
    </AuthShell>
  );
}
