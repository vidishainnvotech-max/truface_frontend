"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { ChartCard, LineChart } from "@/components/charts";
import { ReportStatGrid } from "./ReportStatCard";
import { useToast } from "@/components/ui/Toast";
import { ReportsGlobalSearch } from "./reports-page-chrome";
import { lineStatusMeta, reportMethodMeta } from "@/config/reports-options";
import {
  mockDepartmentShares,
  mockHourlyActive,
  mockLineFeeds,
} from "@/lib/mock-reports";
import type { ReportStat } from "./ReportStatCard";

const STATS: ReportStat[] = [
  { label: "Present Staff", value: "2,412", tag: "84.7% Active", tagTone: "success" },
  { label: "Absent Today", value: "298", tag: "16.3% Off", tagTone: "danger" },
  { label: "Late Today", value: "137", tag: "4.5% Delay", tagTone: "warning" },
];

export function DailyReportTab() {
  const toast = useToast();
  return (
    <div className="space-y-5">
      <ReportsGlobalSearch />

      {/* Section header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">Line Records for Oct 24, 2024</h2>
        <Button size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={() => toast.success("Daily report exported successfully")}>
          Export Daily Data
        </Button>
      </div>

      <ReportStatGrid stats={STATS} cols={3} />

      {/* Detailed Line Feeds */}
      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="text-base font-semibold leading-tight text-primary">Detailed Line Feeds</h3>
          <Badge tone="info" variant="soft">
            Key Records
          </Badge>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                <th className="px-5 py-3 font-semibold">Employee</th>
                <th className="px-5 py-3 font-semibold">Department</th>
                <th className="px-5 py-3 font-semibold">Check-in</th>
                <th className="px-5 py-3 font-semibold">Check-out</th>
                <th className="px-5 py-3 font-semibold">Method</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {mockLineFeeds.map((row) => {
                const method = reportMethodMeta[row.method];
                const status = lineStatusMeta[row.status];
                return (
                  <tr key={row.id} className="transition-colors hover:bg-surface-muted">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={row.employeeName} size="xs" />
                        <div>
                          <div className="text-[13px] font-semibold text-foreground">{row.employeeName}</div>
                          <div className="text-xs text-foreground-muted">ID · {row.employeeId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[13px] text-foreground-secondary">{row.department}</td>
                    <td className="px-5 py-3 text-[13px] tabular-nums text-foreground">{row.checkIn}</td>
                    <td className="px-5 py-3 text-[13px] tabular-nums text-foreground">{row.checkOut}</td>
                    <td className="px-5 py-3">
                      <Badge tone={method.tone} variant="soft">
                        {method.label}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={status.tone} variant="soft">
                        {status.label}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 text-xs text-foreground-muted">
          Showing {mockLineFeeds.length} of 2,412 line records for Oct 24, 2024
        </div>
      </Card>

      {/* Active Count by Department */}
      <ChartCard
        title="Active Count by Department"
        height={260}
        footer={
          <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {mockDepartmentShares.map((d) => (
              <div key={d.label} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: d.color }}
                    aria-hidden
                  />
                  <span className="truncate text-xs font-medium text-foreground-secondary">{d.label}</span>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-base font-bold leading-none text-foreground">{d.pct}%</p>
                  <p className="mt-1 text-[10px] text-foreground-muted">{d.count}</p>
                </div>
              </div>
            ))}
          </div>
        }
      >
        <LineChart
          data={mockHourlyActive}
          series={[
            { key: "today", label: "Today", color: "#f59e0b" },
            { key: "yesterday", label: "Yesterday", color: "#fbbf24" },
          ]}
          xKey="hour"
          curved
          showDots={false}
          yFormatter={(v) => String(v)}
        />
      </ChartCard>
    </div>
  );
}
