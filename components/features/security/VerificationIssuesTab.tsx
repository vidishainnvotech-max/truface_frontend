"use client";

import * as React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import {
  SecurityFilterField,
  SecurityGlobalSearch,
} from "./security-page-chrome";
import { SecurityStatGrid } from "./SecurityStatCard";
import {
  flagStatusMeta,
  flagStatusOptions,
  methodMeta,
  verificationDateRangeOptions,
  verificationLocationOptions,
  verificationMethodOptions,
} from "@/config/security-options";
import { mockVerificationFlags, mockVerificationStats } from "@/lib/mock-security";
import type {
  DateRangeFilter,
  FlagStatusFilter,
  MethodFilter,
  PlantFilter,
} from "@/config/security-options";

export function VerificationIssuesTab() {
  const [dateRange, setDateRange] = React.useState<DateRangeFilter>("24h");
  const [method, setMethod] = React.useState<MethodFilter>("all");
  const [plant, setPlant] = React.useState<PlantFilter>("all");
  const [status, setStatus] = React.useState<FlagStatusFilter>("open");

  const resetFilters = () => {
    setDateRange("24h");
    setMethod("all");
    setPlant("all");
    setStatus("open");
  };

  const rows = React.useMemo(
    () =>
      mockVerificationFlags.filter(
        (f) =>
          (method === "all" || f.method === method) &&
          (plant === "all" || f.plant === plant) &&
          (status === "all" ||
            (status === "open" ? f.status !== "resolved" : f.status === status))
      ),
    [method, plant, status]
  );

  return (
    <div className="space-y-5">
      <SecurityGlobalSearch />

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <SecurityFilterField label="Date Range" className="w-44">
          <Select
            selectSize="sm"
            options={verificationDateRangeOptions}
            value={dateRange}
            onChange={setDateRange}
          />
        </SecurityFilterField>
        <SecurityFilterField label="Method" className="w-72">
          <Select
            selectSize="sm"
            options={verificationMethodOptions}
            value={method}
            onChange={setMethod}
          />
        </SecurityFilterField>
        <SecurityFilterField label="Location" className="w-56">
          <Select
            selectSize="sm"
            options={verificationLocationOptions}
            value={plant}
            onChange={setPlant}
          />
        </SecurityFilterField>
        <SecurityFilterField label="Status" className="w-56">
          <Select
            selectSize="sm"
            options={flagStatusOptions}
            value={status}
            onChange={setStatus}
          />
        </SecurityFilterField>
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="mb-0.5 text-cta hover:text-cta-hover"
        >
          Reset Filters
        </Button>
      </div>

      {/* KPI stat cards */}
      <SecurityStatGrid stats={mockVerificationStats} />

      {/* Active Recognition Flag Log */}
      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="flex items-center gap-2.5 text-base font-semibold leading-tight text-primary">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-danger" aria-hidden />
            Active Recognition Flag Log
          </h3>
          <Badge tone="danger" variant="soft">
            Real-Time
          </Badge>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[960px] text-left">
            <thead>
              <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                <th className="px-5 py-3 font-semibold">Timestamp</th>
                <th className="px-5 py-3 font-semibold">Employee</th>
                <th className="px-5 py-3 font-semibold">Location/Device</th>
                <th className="px-5 py-3 font-semibold">Method</th>
                <th className="px-5 py-3 font-semibold">Failure Reason</th>
                <th className="px-5 py-3 font-semibold">Attempts</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-foreground-muted">
                    No verification flags match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((f) => {
                  const methodInfo = methodMeta[f.method];
                  const statusInfo = flagStatusMeta[f.status];
                  return (
                    <tr key={f.id} className="transition-colors hover:bg-surface-muted">
                      <td className="px-5 py-3">
                        <div className="text-[13px] font-medium tabular-nums text-foreground">{f.time}</div>
                        <div className="text-xs text-foreground-muted">{f.date}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-[13px] font-semibold text-foreground">{f.employeeName}</div>
                        <div className="text-xs text-foreground-muted">ID · {f.employeeId}</div>
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">{f.location}</td>
                      <td className="px-5 py-3">
                        <Badge tone={methodInfo.tone} variant="soft">
                          {methodInfo.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-[13px] font-medium text-danger">{f.failureReason}</td>
                      <td className="px-5 py-3 text-[13px] font-semibold tabular-nums text-foreground">
                        {f.attempts}
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={statusInfo.tone} variant="soft">
                          {statusInfo.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-5 py-3 text-xs text-foreground-muted">
          Showing {rows.length} of {mockVerificationFlags.length} recognition flags
        </div>
      </Card>
    </div>
  );
}
