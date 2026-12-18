"use client";

import * as React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { SecurityFilterField } from "./security-page-chrome";
import { SecurityStatGrid } from "./SecurityStatCard";
import {
  deviceFeedOptions,
  incidentStatusMeta,
  severityFilterOptions,
  severityMeta,
  timeframeOptions,
} from "@/config/security-options";
import { mockSuspiciousIncidents, mockSuspiciousStats } from "@/lib/mock-security";
import type {
  DeviceFeedFilter,
  SeverityFilter,
  TimeframeFilter,
} from "@/config/security-options";

export function SuspiciousActivityTab() {
  const [severity, setSeverity] = React.useState<SeverityFilter>("crit-high");
  const [deviceFeed, setDeviceFeed] = React.useState<DeviceFeedFilter>("all");
  const [timeframe, setTimeframe] = React.useState<TimeframeFilter>("24h");

  const rows = React.useMemo(
    () =>
      mockSuspiciousIncidents.filter((i) =>
        severity === "all"
          ? true
          : severity === "crit-high"
            ? i.severity === "critical" || i.severity === "high"
            : i.severity === severity
      ),
    [severity]
  );

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <SecurityFilterField label="Severity Filter" className="w-64">
          <Select
            selectSize="sm"
            options={severityFilterOptions}
            value={severity}
            onChange={setSeverity}
          />
        </SecurityFilterField>
        <SecurityFilterField label="Device Feed" className="w-72">
          <Select
            selectSize="sm"
            options={deviceFeedOptions}
            value={deviceFeed}
            onChange={setDeviceFeed}
          />
        </SecurityFilterField>
        <SecurityFilterField label="Timeframe" className="w-48">
          <Select
            selectSize="sm"
            options={timeframeOptions}
            value={timeframe}
            onChange={setTimeframe}
          />
        </SecurityFilterField>
      </div>

      {/* KPI stat cards */}
      <SecurityStatGrid stats={mockSuspiciousStats} />

      {/* Active Incident Escalation Desk */}
      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="flex items-center gap-2.5 text-base font-semibold leading-tight text-primary">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-danger" aria-hidden />
            Active Incident Escalation Desk
          </h3>
          <Badge tone="danger" variant="soft">
            Security Alert
          </Badge>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                <th className="px-5 py-3 font-semibold">Timestamp</th>
                <th className="px-5 py-3 font-semibold">Employee</th>
                <th className="px-5 py-3 font-semibold">Incident Type</th>
                <th className="px-5 py-3 font-semibold">Incident Description</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Severity</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-foreground-muted">
                    No incidents match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((i) => {
                  const severityInfo = severityMeta[i.severity];
                  const statusInfo = incidentStatusMeta[i.status];
                  return (
                    <tr key={i.id} className="transition-colors hover:bg-surface-muted">
                      <td className="px-5 py-3 text-[13px] font-medium tabular-nums text-foreground">
                        {i.time}
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-[13px] font-semibold text-foreground">{i.employeeName}</div>
                        <div className="text-xs text-foreground-muted">ID · {i.employeeId}</div>
                      </td>
                      <td className="px-5 py-3 text-[13px] font-semibold text-foreground">
                        {i.incidentType}
                      </td>
                      <td className="max-w-md px-5 py-3 text-[13px] text-foreground-secondary">
                        {i.description}
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">{i.location}</td>
                      <td className="px-5 py-3">
                        <Badge tone={severityInfo.tone}>{severityInfo.label}</Badge>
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
          Showing {rows.length} of {mockSuspiciousIncidents.length} escalated incidents
        </div>
      </Card>
    </div>
  );
}
