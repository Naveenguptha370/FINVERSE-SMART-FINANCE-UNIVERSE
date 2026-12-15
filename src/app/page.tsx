import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Lock,
  Orbit,
  PieChart,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  {
    icon: Wallet,
    title: "Multi-Account Command",
    desc: "Cash, checking, savings, credit cards, and brokerage accounts unified with decimal-safe precision.",
  },
  {
    icon: PieChart,
    title: "Intelligent Budgets",
    desc: "Monthly category caps, real-time utilization tracking, and automated overspend alert triggers.",
  },
  {
    icon: Target,
    title: "Savings Goals",
    desc: "Track emergency funds, travel, and major milestones with required monthly pace calculations.",
  },
  {
    icon: TrendingUp,
    title: "Portfolio & Investments",
    desc: "Manual asset tracking, allocation breakdowns, cost basis, and clear simulated-data labeling.",
  },
  {
    icon: BarChart3,
    title: "Deep Financial Analytics",
    desc: "Net worth trajectories, cash-flow trends, savings rates, and printable PDF/CSV financial reports.",
  },
  {
    icon: Sparkles,
    title: "Grounded AI Insights",
    desc: "Read-only Q&A and spending analysis derived strictly from your authorized MySQL records.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-background bg-finverse-gradient">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-600 text-white shadow-lg shadow-cyan-500/25">
            <Orbit className="h-5 w-5" />
          </div>
          <span className="gradient-text text-lg font-bold tracking-wider">FINVERSE</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <Button asChild>
              <Link href="/dashboard">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 pb-24 pt-12 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="cyan" className="mb-5">
            <ShieldCheck className="h-3.5 w-3.5" /> Powered Exclusively by MySQL 8.0+ &amp; Prisma ORM
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Navigate Your Entire{" "}
            <span className="gradient-text">Financial Universe</span>
          </h1>
          <p className="mt-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            FINVERSE unifies accounts, atomic transactions, budgets, savings goals, investments,
            debt payoff modeling, analytics, and grounded AI insights in one futuristic command center.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild className="w-full sm:w-auto">
              <Link href={user ? "/dashboard" : "/register"}>
                {user ? "Go to Command Center" : "Launch Your Universe"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
              <Link href="/login">
                <Lock className="h-4 w-4" /> Sign in to Demo
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Decimal-safe accounting · HttpOnly DB-backed sessions · Zero SQLite or PostgreSQL fallbacks
          </p>
        </div>

        <div className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="glass-card group rounded-2xl p-6 transition-all hover:border-cyan-500/40"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
