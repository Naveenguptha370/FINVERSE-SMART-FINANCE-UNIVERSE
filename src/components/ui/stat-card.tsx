"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: string;
  trendLabel?: string;
  trendVariant?: "emerald" | "rose" | "amber" | "default";
  icon?: React.ReactNode;
  className?: string;
}

/**
 * Reusable KPI summary card with optional trend badge and header icon.
 */
export function StatCard({
  title,
  value,
  subtitle,
  trendLabel,
  trendVariant = "default",
  icon,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground">{title}</CardTitle>
        {icon && <div className="text-cyan-400">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {(subtitle || trendLabel) && (
          <div className="mt-2 flex items-center gap-2">
            {trendLabel && <Badge variant={trendVariant}>{trendLabel}</Badge>}
            {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
