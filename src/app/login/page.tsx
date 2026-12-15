"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Orbit } from "lucide-react";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = params.get("redirect") || "/dashboard";
  const [submitting, setSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Sign in failed");
        return;
      }
      toast.success("Welcome back to FINVERSE");
      router.push(json.user?.onboardingCompleted ? redirect : "/onboarding");
      router.refresh();
    } catch {
      toast.error("Network error. Ensure the server is running and DATABASE_URL points to a writable SQLite file.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="glass-card w-full max-w-md finverse-glow">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-600 text-white shadow-lg shadow-cyan-500/25">
          <Orbit className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold">Sign in to FINVERSE</CardTitle>
        <CardDescription>Access your encrypted personal finance command center</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="you@example.com" {...register("email")} />
            {errors.email && <p className="text-xs text-rose-400">{errors.email.message}</p>}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-cyan-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
            {errors.password && <p className="text-xs text-rose-400">{errors.password.message}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </Button>
        </form>

        <div className="mt-4 rounded-lg border border-border/70 bg-secondary/40 p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Seeded demo account:</p>
          <p className="mt-0.5 font-mono">demo@finverse.app / Finverse123!</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2 h-7 px-2 text-cyan-400"
            onClick={() => {
              setValue("email", "demo@finverse.app");
              setValue("password", "Finverse123!");
            }}
          >
            Fill demo credentials
          </Button>
        </div>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          New to FINVERSE?{" "}
          <Link href="/register" className="font-medium text-cyan-400 hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-finverse-gradient p-4">
      <React.Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
        <LoginForm />
      </React.Suspense>
    </div>
  );
}
