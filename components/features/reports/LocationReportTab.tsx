"use client";

import * as React from "react";
import { Activity } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ChartCard, DonutChart, LineChart } from "@/components/charts";
import { ReportFilterField, ReportsGlobalSearch } from "./reports-page-chrome";
import { ReportStatGrid } from "./ReportStatCard";
import { useToast } from "@/components/ui/Toast";
import { locationHubOptions, reportTimeframeOptions } from "@/config/reports-options";
import {
  mockDeploymentSegments,
  mockIotNodes,
  mockLocationTrend,
} from "@/lib/mock-reports";
import type { LocationHubFilter, ReportTimeframeFilter } from "@/config/reports-options";
import type { ReportStat } from "./ReportStatCard";

const STATS: ReportStat[] = [
  { label: "Connected Active Devices", value: "12 Edge Terminals", tag: "9/10 Online", tagTone: "success" },
  { label: "Location Punch Averages", value: "09:04 AM", tag: "Within 9am SLA", tagTone: "success" },
  { label: "Average Match Confidence", value: "99.2%", tag: "High accuracy", tagTone: "success" },
  { label: "Sync Queue", value: "23 Pending", tag: "Needs attention", tagTone: "warning" },
];

export function LocationReportTab() {
  const toast = useToast();
  const [hub, setHub] = React.useState<LocationHubFilter>("pune");
  const [timeframe, setTimeframe] = React.useState<ReportTimeframeFilter>("30d");

  return (
    <div className="space-y-5">
      <ReportsGlobalSearch />

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <ReportFilterField label="Location Hub" className="w-72">
          <Select selectSize="sm" options={locationHubOptions} value={hub} onChange={setHub} />
        </ReportFilterField>
        <ReportFilterField label="Report Timeframe" className="w-56">
          <Select
            selectSize="sm"
            options={reportTimeframeOptions}
            value={timeframe}
            onChange={setTimeframe}
          />
        </ReportFilterField>
        <Button
          variant="outline"
          className="mb-0.5"
          leftIcon={<Activity className="h-4 w-4" />}
          onClick={() => toast.success("Location performance metrics generated successfully")}
        >
          Generate Performance Metrics
        </Button>
      </div>

      <ReportStatGrid stats={STATS} cols={4} />

      {/* IoT node stats + Deployment share */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card padding="none">
          <div className="border-b border-border px-5 py-4">
            <h3 className="text-base font-semibold leading-tight text-primary">
              Active IoT Node Statistics
            </h3>
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                  <th className="px-5 py-3 font-semibold">Device Name</th>
                  <th className="px-5 py-3 font-semibold">Mounted Location</th>
                  <th className="px-5 py-3 font-semibold">State</th>
                  <th className="px-5 py-3 font-semibold">Match Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {mockIotNodes.map((node) => (
                  <tr key={node.id} className="transition-colors hover:bg-surface-muted">
                    <td className="px-5 py-3 text-[13px] font-semibold text-foreground">{node.device}</td>
                    <td className="px-5 py-3 text-[13px] text-foreground-secondary">{node.location}</td>
                    <td className="px-5 py-3">
                      <Badge tone={node.state === "online" ? "success" : "neutral"} variant="soft" dot>
                        {node.state === "online" ? "Online" : "Offline"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-[13px] font-semibold tabular-nums text-foreground">
                      {node.confidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Deployment segment share (Pune Plant)" />
          <div className="flex items-center gap-6">
            <div className="h-32 w-32 shrink-0">
              <DonutChart
                data={mockDeploymentSegments.map((s) => ({ name: s.name, value: s.value, color: s.color }))}
                centerValue="1.4x"
                centerLabel="Mix"
                thickness={14}
              />
            </div>
            <ul className="min-w-0 flex-1 space-y-3 text-xs">
              {mockDeploymentSegments.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-foreground-secondary">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: s.color }}
                      aria-hidden
                    />
                    <span className="truncate">{s.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-foreground">
                    {s.value.toLocaleString("en-US")} · {s.pct}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {/* Location Attendance Trend */}
      <ChartCard title="Location Attendance Trend (Last 7 Days)" height={260}>
        <LineChart
          data={mockLocationTrend}
          series={[{ key: "headcount", label: "Headcount", color: "#2563eb" }]}
          xKey="day"
          curved={false}
          showDots
          yFormatter={(v) => v.toLocaleString("en-US")}
        />
      </ChartCard>
    </div>
  );
}
