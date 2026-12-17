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
  firm_name: z.string().min(2, "Firm name is required"),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().optional(),
  username: z.string().min(3, "At least 3 characters"),
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "At least 8 characters"),
  phone: z.string().optional(),
});

type Form = z.infer<typeof schema>;

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  async function onSubmit(values: Form) {
    try {
      await signup(values as Record<string, string>);
      toast.success("Firm created — welcome to e-Wakeel");
      router.push("/app");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Signup failed");
    }
  }

  return (
    <AuthShell
      title="Create your firm"
      subtitle="Free access to get started. You become the firm admin and can invite staff and clients."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label className="text-xs">Firm / chamber name</Label>
          <Input className="h-10 text-sm" placeholder="e.g. Malik & Associates" {...register("firm_name")} />
          {errors.firm_name && (
            <p className="mt-1 text-xs text-destructive">{errors.firm_name.message}</p>
          )}
        </div>
        <div>
          <Label className="text-xs">First name</Label>
          <Input className="h-10 text-sm" {...register("first_name")} />
          {errors.first_name && (
            <p className="mt-1 text-xs text-destructive">{errors.first_name.message}</p>
          )}
        </div>
        <div>
          <Label className="text-xs">Last name</Label>
          <Input className="h-10 text-sm" {...register("last_name")} />
        </div>
        <div>
          <Label className="text-xs">Username</Label>
          <Input className="h-10 text-sm" {...register("username")} />
          {errors.username && (
            <p className="mt-1 text-xs text-destructive">{errors.username.message}</p>
          )}
        </div>
        <div>
          <Label className="text-xs">Phone</Label>
          <Input className="h-10 text-sm" placeholder="03xx…" {...register("phone")} />
        </div>
        <div className="sm:col-span-2">
          <Label className="text-xs">Email</Label>
          <Input className="h-10 text-sm" type="email" {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="sm:col-span-2">
          <Label className="text-xs">Password</Label>
          <Input className="h-10 text-sm" type="password" {...register("password")} />
          {errors.password && (
            <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
          )}
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" className="h-10 w-full text-sm" disabled={isSubmitting}>
            {isSubmitting ? "Creating firm…" : "Sign up & open dashboard"}
          </Button>
        </div>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Login
        </Link>
      </p>
    </AuthShell>
  );
}
