"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import {
  AttendancePageTitle,
  AttendanceHeaderActions,
  AttendanceGlobalSearch,
  LiveAttendanceTable,
} from "@/components/features/attendance";
import { listAttendance } from "@/lib/api/attendance";
import { listEmployees } from "@/lib/api/employees";
import { apiAttendanceToLiveEntry } from "@/lib/api/mappers";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/ui/Toast";
import type { LiveAttendanceEntry } from "@/types/attendance";
import type { Employee } from "@/types/employees";

export default function LiveAttendancePage() {
  const { user } = useAuth();
  const toast = useToast();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const [entries, setEntries] = React.useState<LiveAttendanceEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = React.useState("Just now");
  const [tick, setTick] = React.useState(0);
  const employeesRef = React.useRef<Map<string, Employee>>(new Map());

  // Employee enrichment map (fetched once; lookup failures fall back to ids).
  React.useEffect(() => {
    let cancelled = false;
    listEmployees()
      .then(({ employees }) => {
        if (!cancelled) employeesRef.current = new Map(employees.map((e) => [e.id, e]));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    listAttendance(tenantNumericId)
      .then(({ records }) => {
        if (cancelled) return;
        const byId = employeesRef.current;
        setEntries(
          records
            .filter((r) => r.checkInAt)
            .sort((a, b) => String(b.checkInAt).localeCompare(String(a.checkInAt)))
            .map((r) => {
              const emp = byId.get(r.employeePublicId);
              return apiAttendanceToLiveEntry(
                r,
                emp ? { employeeName: emp.fullName, department: emp.department, location: emp.location } : undefined
              );
            })
        );
        setError(null);
        setLoading(false);
        setLastUpdated("Just now");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load live attendance.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick, tenantNumericId]);

  // Poll every 30s + "a few seconds ago" label aging.
  React.useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  React.useEffect(() => {
    if (tick === 0) return;
    const id = setTimeout(() => setLastUpdated("A few seconds ago"), 10_000);
    return () => clearTimeout(id);
  }, [tick]);

  return (
    <DashboardLayout
      guarded={false}
      header={
        <AttendancePageTitle
          title="Live Monitoring Terminal"
          subtitle="Continuous verification activity across all access control devices"
        />
      }
      headerActions={
        <AttendanceHeaderActions updatedLabel={`Last updated: ${lastUpdated}`} />
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AttendanceGlobalSearch placeholder="Global Search — employees, locations, reports..." />
        <Badge tone="success" variant="soft" dot>
          Streaming
        </Badge>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              toast.info("Retrying…");
              setLoading(true);
              setTick((t) => t + 1);
            }}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {loading && entries.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-border bg-surface py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      ) : (
        <LiveAttendanceTable entries={entries} />
      )}
    </DashboardLayout>
  );
}
