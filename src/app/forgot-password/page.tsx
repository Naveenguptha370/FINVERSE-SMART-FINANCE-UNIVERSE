"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [devToken, setDevToken] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Request failed");
        return;
      }
      setSent(true);
      if (json.resetTokenDev) setDevToken(json.resetTokenDev);
      toast.success("Password reset request processed");
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-finverse-gradient p-4">
      <Card className="glass-card w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-cyan-400">
            <KeyRound className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-bold">Reset your password</CardTitle>
          <CardDescription>Enter your email to generate a secure reset token</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4 text-center text-sm">
              <p className="text-muted-foreground">
                If an account exists for <span className="text-foreground">{email}</span>, a reset
                link has been created.
              </p>
              {devToken && (
                <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 text-left text-xs">
                  <p className="font-semibold text-cyan-300">Development Reset Link:</p>
                  <Link
                    href={`/reset-password?token=${devToken}`}
                    className="mt-1 block break-all text-cyan-400 underline"
                  >
                    /reset-password?token={devToken}
                  </Link>
                </div>
              )}
              <Button variant="outline" asChild className="w-full">
                <Link href="/login">Back to Sign in</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Reset Link
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                <Link href="/login" className="text-cyan-400 hover:underline">
                  Back to Sign in
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
