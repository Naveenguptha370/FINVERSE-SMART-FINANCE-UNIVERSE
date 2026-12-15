"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = React.useState<"idle" | "verifying" | "success" | "error">("idle");

  const handleVerify = async () => {
    if (!token) return;
    setStatus("verifying");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const json = await res.json();
        toast.error(json.error || "Verification failed");
        setStatus("error");
        return;
      }
      setStatus("success");
      toast.success("Email verified!");
    } catch {
      setStatus("error");
      toast.error("Network error");
    }
  };

  return (
    <Card className="glass-card w-full max-w-md text-center">
      <CardHeader>
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
          {status === "success" ? <CheckCircle2 className="h-6 w-6 text-emerald-400" /> : <MailCheck className="h-6 w-6" />}
        </div>
        <CardTitle>Email Verification</CardTitle>
        <CardDescription>Confirm your FINVERSE email address</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === "success" ? (
          <>
            <p className="text-sm text-emerald-400">Your email address has been verified.</p>
            <Button asChild className="w-full">
              <Link href="/dashboard">Continue to Dashboard</Link>
            </Button>
          </>
        ) : token ? (
          <Button onClick={handleVerify} className="w-full" disabled={status === "verifying"}>
            {status === "verifying" && <Loader2 className="h-4 w-4 animate-spin" />}
            Verify Email Now
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Open the verification link from your email inbox to confirm your address.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-finverse-gradient p-4">
      <React.Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
        <VerifyEmailContent />
      </React.Suspense>
    </div>
  );
}
