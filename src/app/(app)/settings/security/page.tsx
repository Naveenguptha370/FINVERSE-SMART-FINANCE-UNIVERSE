"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/utils";

interface SessionRow {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  lastSeenAt: string;
}

export default function SecuritySettingsPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [sessions, setSessions] = React.useState<SessionRow[]>([]);
  const [currentSessionId, setCurrentSessionId] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => {
        setSessions(j.sessions || []);
        setCurrentSessionId(j.currentSessionId || "");
      });
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "password",
          data: { currentPassword, newPassword },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not update password");
        return;
      }
      toast.success("Password changed securely");
      setCurrentPassword("");
      setNewPassword("");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Permanently delete your FINVERSE account and all SQLite financial records?")) {
      return;
    }
    const res = await fetch("/api/settings", { method: "DELETE" });
    if (res.ok) {
      toast.success("Account deleted");
      router.push("/");
      router.refresh();
    } else {
      toast.error("Failed to delete account");
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Settings
      </Link>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Use a strong password with uppercase, lowercase, and numbers</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <Input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>Database-backed sessions stored in SQLite</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-border/60 p-3 text-xs">
              <div>
                <p className="font-medium truncate max-w-sm">{s.userAgent || "Web Session"}</p>
                <p className="text-muted-foreground">{s.ipAddress || "local"} · Last active {formatShortDate(s.lastSeenAt)}</p>
              </div>
              {s.id === currentSessionId && <Badge variant="emerald">Current</Badge>}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-rose-500/30 bg-rose-500/5">
        <CardHeader>
          <CardTitle className="text-rose-400">Danger Zone</CardTitle>
          <CardDescription>Permanently remove your user profile and all associated financial data.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={handleDeleteAccount}>
            <Trash2 className="h-4 w-4" /> Delete Account Permanently
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
