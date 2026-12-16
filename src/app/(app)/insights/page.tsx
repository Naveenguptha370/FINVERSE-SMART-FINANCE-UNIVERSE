"use client";

import * as React from "react";
import { Sparkles, Send, ShieldAlert, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface Insight {
  id: string;
  title: string;
  category: string;
  severity: "positive" | "info" | "warning";
  summary: string;
  recommendation: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function InsightsPage() {
  const [insights, setInsights] = React.useState<Insight[]>([]);
  const [disclaimer, setDisclaimer] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [question, setQuestion] = React.useState("");
  const [asking, setAsking] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);

  React.useEffect(() => {
    fetch("/api/insights")
      .then((r) => r.json())
      .then((j) => {
        setInsights(j.insights || []);
        setDisclaimer(j.disclaimer || "");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setQuestion("");
    setAsking(true);
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to analyze question");
        return;
      }
      setMessages((prev) => [...prev, { role: "assistant", content: json.answer }]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">AI Financial Insights</h1>
          <Badge variant="violet"><Sparkles className="h-3 w-3" /> AI-Generated</Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Grounded analysis derived strictly from your authorized SQLite records
        </p>
      </div>

      {disclaimer && (
        <div className="flex items-start gap-2.5 rounded-xl border border-violet-500/30 bg-violet-500/10 p-3.5 text-xs text-violet-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
          <p>{disclaimer}</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            insights.map((ins) => (
              <Card key={ins.id} className="glass-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base">{ins.title}</CardTitle>
                  <Badge
                    variant={
                      ins.severity === "positive"
                        ? "emerald"
                        : ins.severity === "warning"
                          ? "amber"
                          : "cyan"
                    }
                  >
                    {ins.category.replace("_", " ")}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-muted-foreground">{ins.summary}</p>
                  <p className="rounded-lg border border-border/60 bg-secondary/40 p-3 text-xs">
                    <strong className="text-cyan-400">Recommendation:</strong> {ins.recommendation}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="glass-card flex h-[480px] flex-col">
          <CardHeader>
            <CardTitle>Ask Your Financial Data</CardTitle>
            <CardDescription>Read-only Q&amp;A. Never executes transactions.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden">
            <div className="flex-1 space-y-3 overflow-y-auto pr-1 text-sm">
              {messages.length === 0 ? (
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>Try asking:</p>
                  {["What is my net worth?", "What is my top spending category?", "How is my savings rate?"].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setQuestion(prompt)}
                      className="block w-full rounded-lg border border-border/60 bg-secondary/30 px-3 py-2 text-left hover:border-cyan-500/40"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              ) : (
                messages.map((m, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-3 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "ml-6 bg-blue-600/20 text-foreground"
                        : "mr-4 border border-border/60 bg-secondary/50 text-muted-foreground"
                    }`}
                  >
                    {m.content}
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAsk} className="flex gap-2">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about your finances..."
              />
              <Button type="submit" size="icon" disabled={asking} aria-label="Send question">
                {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
