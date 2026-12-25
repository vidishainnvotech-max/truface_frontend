"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ChartCard, LineChart } from "@/components/charts";
import { ReportStatGrid } from "./ReportStatCard";
import { useToast } from "@/components/ui/Toast";
import { ReportsGlobalSearch } from "./reports-page-chrome";
import {
  mockDepartmentComparison,
  mockLocationYield,
  mockMonthlyVolume,
} from "@/lib/mock-reports";
import type { ReportStat } from "./ReportStatCard";

const STATS: ReportStat[] = [
  { label: "Working Days", value: "24 Days", tag: "Planned cycle", tagTone: "info" },
  { label: "Avg. Attendance", value: "92.4%", tag: "Industrial Standard", tagTone: "info" },
  { label: "Total Late Entry", value: "284 Incidents", tag: "4.2% Threshold", tagTone: "danger" },
  { label: "Total Absenteeism", value: "412 Cases", tag: "Under quota limit", tagTone: "success" },
];

function ShareBars({
  items,
}: {
  items: { label: string; right: string; pct: number; color: string }[];
}) {
  return (
    <ul className="space-y-4">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground-secondary">{i.label}</span>
            <span className="font-semibold text-foreground">{i.right}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-bg">
            <div
              className="h-full rounded-full"
              style={{ width: `${i.pct}%`, backgroundColor: i.color }}
              role="progressbar"
              aria-valuenow={i.pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={i.label}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function MonthlyReportTab() {
  const toast = useToast();
  return (
    <div className="space-y-5">
      <ReportsGlobalSearch />

      {/* Section header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">Historical Performance: October 2024</h2>
        <Button size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={() => toast.success("Monthly summary exported successfully")}>
          Export Monthly Summary
        </Button>
      </div>

      <ReportStatGrid stats={STATS} cols={4} />

      {/* Attendance Volume Over October */}
      <ChartCard
        title="Attendance Volume Over October"
        action={<span className="text-xs font-medium text-foreground-muted">Daily Active Headcount</span>}
        height={300}
      >
        <LineChart
          data={mockMonthlyVolume}
          series={[{ key: "headcount", label: "Active Headcount", color: "#2563eb" }]}
          xKey="day"
          area
          curved
          yFormatter={(v) => formatCompact(v)}
        />
      </ChartCard>

      {/* Department comparison + Location yield */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Department Comparison" />
          <ShareBars
            items={mockDepartmentComparison.map((d) => ({
              label: d.label,
              right: `${d.staff.toLocaleString("en-US")} Staff`,
              pct: d.pct,
              color: d.color,
            }))}
          />
        </Card>

        <Card>
          <CardHeader title="Location Yield Performance" />
          <ShareBars
            items={mockLocationYield.map((l) => ({
              label: l.label,
              right: `${l.pct}%`,
              pct: l.pct,
              color: l.color,
            }))}
          />
        </Card>
      </div>
    </div>
  );
}

function formatCompact(v: number) {
  return v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v);
}
