"use client";

import * as React from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { SearchBar } from "@/components/common/SearchBar";
import { LogFilterField } from "./logs-page-chrome";
import {
  auditActionOptions,
  auditActorOptions,
  auditDateRangeOptions,
  auditResultMeta,
  auditRoleMeta,
  type AuditActionFilter,
  type AuditActorFilter,
  type AuditDateRangeFilter,
} from "@/config/audit-options";
import { mockAuditLogs } from "@/lib/mock-audit";

const PAGE_SIZE = 10;

export function AuditLogTable() {
  const [search, setSearch] = React.useState("");
  const [dateRange, setDateRange] = React.useState<AuditDateRangeFilter>("24h");
  const [actor, setActor] = React.useState<AuditActorFilter>("all");
  const [action, setAction] = React.useState<AuditActionFilter>("all");
  const [page, setPage] = React.useState(1);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return mockAuditLogs.filter((row) => {
      if (actor !== "all" && row.role !== actor) return false;
      if (action !== "all" && row.category !== action) return false;
      if (!q) return true;
      return (
        row.actor.toLowerCase().includes(q) ||
        row.action.toLowerCase().includes(q) ||
        row.target.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q)
      );
    });
  }, [search, actor, action]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Filter row */}
      <div className="flex flex-wrap items-end gap-3">
        <LogFilterField label="Search">
          <SearchBar
            value={search}
            onChange={resetPage(setSearch)}
            inputSize="sm"
            placeholder="Search admin logs..."
            className="w-full sm:w-72"
            aria-label="Search admin logs"
          />
        </LogFilterField>
        <LogFilterField label="Date Range" className="w-44">
          <Select
            options={auditDateRangeOptions}
            value={dateRange}
            onChange={resetPage(setDateRange)}
            selectSize="sm"
            aria-label="Date range"
          />
        </LogFilterField>
        <LogFilterField label="Actor Type" className="w-52">
          <Select
            options={auditActorOptions}
            value={actor}
            onChange={resetPage(setActor)}
            selectSize="sm"
            aria-label="Actor type"
          />
        </LogFilterField>
        <LogFilterField label="Action Type" className="w-60">
          <Select
            options={auditActionOptions}
            value={action}
            onChange={resetPage(setAction)}
            selectSize="sm"
            aria-label="Action type"
          />
        </LogFilterField>
      </div>

      {/* Audit table */}
      <Card padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="flex items-center gap-2.5 text-base font-semibold text-primary">
            <span className="h-2 w-2 rounded-full bg-cta" aria-hidden />
            Database Operations Audit
          </h3>
          <Badge tone="info" variant="outline">
            Immutable Log
          </Badge>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[1020px] text-left">
            <thead>
              <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                <th className="px-5 py-3 font-semibold">Timestamp</th>
                <th className="px-5 py-3 font-semibold">Actor</th>
                <th className="px-5 py-3 font-semibold">Action</th>
                <th className="px-5 py-3 font-semibold">Target / Entity</th>
                <th className="px-5 py-3 font-semibold">Location / Device</th>
                <th className="px-5 py-3 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-foreground-muted">
                    No audit activities match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const result = auditResultMeta[row.result];
                  return (
                    <tr key={row.id} className="transition-colors hover:bg-surface-muted">
                      <td className="px-5 py-3 text-[13px] tabular-nums text-foreground-secondary">{row.time}</td>
                      <td className="px-5 py-3">
                        <div className="text-[13px] font-semibold text-foreground">{row.actor}</div>
                        <div className="text-xs italic text-foreground-muted">{auditRoleMeta[row.role]}</div>
                      </td>
                      <td className="px-5 py-3 text-[13px] font-semibold text-foreground">{row.action}</td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">{row.target}</td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">{row.location}</td>
                      <td className="px-5 py-3">
                        <Badge tone={result.tone} variant="text">
                          {result.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          <p className="text-xs text-foreground-muted">
            Showing {filtered.length === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length} audit activities
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
