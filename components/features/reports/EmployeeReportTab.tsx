"use client";

import * as React from "react";
import { FileBarChart2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ChartCard, LineChart } from "@/components/charts";
import { ReportFilterField, ReportsGlobalSearch } from "./reports-page-chrome";
import { ReportStatGrid } from "./ReportStatCard";
import { useToast } from "@/components/ui/Toast";
import {
  recentLogMethodMeta,
  reportEmployeeOptions,
  timeWindowOptions,
} from "@/config/reports-options";
import { mockPunchDeviation, mockRecentLog } from "@/lib/mock-reports";
import { cn } from "@/lib/utils";
import type { EmployeeFilter, TimeWindowFilter } from "@/config/reports-options";
import type { ReportStat } from "./ReportStatCard";

const STATS: ReportStat[] = [
  { label: "Estimated Work Days", value: "27 Days", tag: "To fulfill quota", tagTone: "success", valueTone: "success" },
  { label: "Present Today", value: "22 Days", tag: "In plan schedule", tagTone: "success", valueTone: "success" },
  { label: "Absent Cycles", value: "2 Days", tag: "Evaluating permissions", tagTone: "danger", valueTone: "danger" },
  { label: "Late Escalations", value: "3 Incidents", tag: "Shift start drift", tagTone: "warning", valueTone: "warning" },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Oct 2024 starts on a Tuesday → one leading blank cell (Monday). */
const LEADING_BLANKS = 1;
const DAYS_IN_MONTH = 31;
const ABSENT_DAY = 21;
const TODAY_DAY = 24;

function dayClassName(day: number) {
  if (day === ABSENT_DAY) return "bg-danger-bg text-danger font-semibold";
  const weekday = (day + LEADING_BLANKS - 1) % 7; // 0 = Mon
  if (weekday === 6) return "bg-surface-muted text-foreground-muted"; // Sunday
  if (day === TODAY_DAY) return "bg-success-bg text-success font-semibold ring-2 ring-cta";
  return "bg-success-bg text-success";
}

export function EmployeeReportTab() {
  const toast = useToast();
  const [employee, setEmployee] = React.useState<EmployeeFilter>("rajesh");
  const [timeWindow, setTimeWindow] = React.useState<TimeWindowFilter>("30d");

  return (
    <div className="space-y-5">
      <ReportsGlobalSearch />

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <ReportFilterField label="Select Employee" className="w-64">
          <Select
            selectSize="sm"
            options={reportEmployeeOptions}
            value={employee}
            onChange={setEmployee}
          />
        </ReportFilterField>
        <ReportFilterField label="Time Window" className="w-56">
          <Select
            selectSize="sm"
            options={timeWindowOptions}
            value={timeWindow}
            onChange={setTimeWindow}
          />
        </ReportFilterField>
        <Button
          variant="outline"
          className="mb-0.5"
          leftIcon={<FileBarChart2 className="h-4 w-4" />}
          onClick={() => toast.success("Employee report generated successfully")}
        >
          Generate Report
        </Button>
      </div>

      <ReportStatGrid stats={STATS} cols={4} />

      {/* Check-in Punch Deviation */}
      <ChartCard title="Check-in Punch Deviation (Minutes Late)" height={240}>
        <LineChart
          data={mockPunchDeviation}
          series={[{ key: "minutes", label: "Minutes Late", color: "#2563eb" }]}
          xKey="day"
          curved={false}
          showDots
          yFormatter={(v) => `${v}m`}
        />
      </ChartCard>

      {/* Heatmap + Recent log */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-4">
            <h3 className="text-base font-semibold text-primary leading-tight">
              Monthly Presence Heatmap (October)
            </h3>
          </div>
          <div className="grid grid-cols-7 gap-1.5 pb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-center text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: LEADING_BLANKS }, (_, i) => (
              <div key={`blank-${i}`} />
            ))}
            {Array.from({ length: DAYS_IN_MONTH }, (_, i) => {
              const day = i + 1;
              return (
                <div
                  key={day}
                  className={cn(
                    "flex h-9 w-full items-center justify-center rounded-md text-xs tabular-nums transition-colors",
                    dayClassName(day)
                  )}
                >
                  {day}
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-foreground-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-success-bg" aria-hidden /> Present
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-danger-bg" aria-hidden /> Absent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-surface-muted" aria-hidden /> Rest day
            </span>
          </div>
        </Card>

        <Card padding="none">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h3 className="text-base font-semibold leading-tight text-primary">Recent Attendance Log</h3>
            <Badge tone="info" variant="soft">
              Last 5 entries
            </Badge>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Check-in</th>
                  <th className="px-5 py-3 font-semibold">Check-out</th>
                  <th className="px-5 py-3 font-semibold">Duration</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {mockRecentLog.map((row) => {
                  const method = row.method ? recentLogMethodMeta[row.method] : null;
                  return (
                    <tr key={row.date} className="transition-colors hover:bg-surface-muted">
                      <td className="px-5 py-3 text-[13px] font-semibold tabular-nums text-foreground">
                        {row.date}
                      </td>
                      <td className="px-5 py-3 text-[13px] tabular-nums text-foreground-secondary">
                        {row.checkIn}
                      </td>
                      <td className="px-5 py-3 text-[13px] tabular-nums text-foreground-secondary">
                        {row.checkOut}
                      </td>
                      <td className="px-5 py-3 text-[13px] tabular-nums text-foreground-secondary">
                        {row.duration}
                      </td>
                      <td className="px-5 py-3">
                        {method ? (
                          <Badge tone={method.tone} variant="soft">
                            {method.label}
                          </Badge>
                        ) : (
                          <span className="text-[13px] text-foreground-muted">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={row.status === "success" ? "success" : "danger"} variant="soft">
                          {row.status === "success" ? "Success" : "Absent"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
