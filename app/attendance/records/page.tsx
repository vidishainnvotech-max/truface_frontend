"use client";

import * as React from "react";
import { LogIn, LogOut } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import {
  AttendancePageTitle,
  AttendanceHeaderActions,
  AttendanceGlobalSearch,
  AttendanceRecordsTable,
} from "@/components/features/attendance";
import { listAttendance, checkInAttendance, checkOutAttendance } from "@/lib/api/attendance";
import { listEmployees } from "@/lib/api/employees";
import { apiAttendanceToListRecord } from "@/lib/api/mappers";
import { useAuth } from "@/context/auth-context";
import type { AttendanceRecord } from "@/types/attendance";
import type { Employee } from "@/types/employees";
import type { SelectOption } from "@/types/ui";

export default function AttendanceRecordsPage() {
  const toast = useToast();
  const { user } = useAuth();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const [rows, setRows] = React.useState<AttendanceRecord[]>([]);
  const [total, setTotal] = React.useState(0);
  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);
  const [punchEmployeeId, setPunchEmployeeId] = React.useState("");
  const [punching, setPunching] = React.useState<"in" | "out" | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      // Employee enrichment (names/departments) — failures just leave fallbacks.
      let byId = new Map<string, Employee>();
      try {
        const { employees: emps } = await listEmployees();
        byId = new Map(emps.map((e) => [e.id, e]));
        if (!cancelled) setEmployees(emps);
      } catch {
        // keep empty
      }
      try {
        const { records, total: apiTotal } = await listAttendance(tenantNumericId);
        if (!cancelled) {
          setRows(
            records.map((r) => {
              const emp = byId.get(r.employeePublicId);
              return apiAttendanceToListRecord(
                r,
                emp ? { employeeName: emp.fullName, department: emp.department, location: emp.location } : undefined
              );
            })
          );
          setTotal(apiTotal);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load attendance records.");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tick, tenantNumericId]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setTick((t) => t + 1);
    toast.info("Retrying…");
  };

  const punch = async (kind: "in" | "out") => {
    if (!punchEmployeeId) return;
    const emp = employees.find((e) => e.id === punchEmployeeId);
    setPunching(kind);
    try {
      const record =
        kind === "in"
          ? await checkInAttendance(punchEmployeeId, tenantNumericId)
          : await checkOutAttendance(punchEmployeeId, tenantNumericId);
      toast.success(
        kind === "in"
          ? `Checked in ${emp?.fullName ?? "employee"} successfully`
          : `Checked out ${emp?.fullName ?? "employee"} successfully`
      );
      void record;
      setTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${kind === "in" ? "check in" : "check out"}.`);
    } finally {
      setPunching(null);
    }
  };

  const employeeOptions: SelectOption[] = employees.map((e) => ({
    label: e.employeeCode ? `${e.employeeCode} · ${e.fullName}` : e.fullName,
    value: e.id,
  }));

  return (
    <DashboardLayout
      guarded={false}
      header={
        <AttendancePageTitle
          title="Attendance Records"
          subtitle="Comprehensive logs of factory & field workforce attendance"
        />
      }
      headerActions={<AttendanceHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <AttendanceGlobalSearch />

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button type="button" onClick={retry} className="font-semibold underline underline-offset-2">
            Retry
          </button>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1 sm:max-w-sm">
            <label htmlFor="manual-punch-employee" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
              Manual Punch — Employee
            </label>
            <Select
              id="manual-punch-employee"
              options={[{ label: "Select employee", value: "" }, ...employeeOptions]}
              value={punchEmployeeId}
              onChange={setPunchEmployeeId}
              selectSize="sm"
              aria-label="Employee for manual punch"
            />
          </div>
          <Button
            size="sm"
            leftIcon={<LogIn className="h-3.5 w-3.5" />}
            disabled={!punchEmployeeId}
            loading={punching === "in"}
            onClick={() => void punch("in")}
          >
            Check In
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            disabled={!punchEmployeeId}
            loading={punching === "out"}
            onClick={() => void punch("out")}
          >
            Check Out
          </Button>
        </div>
      </Card>

      {loading && rows.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-border bg-surface py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      ) : (
        <AttendanceRecordsTable rows={rows} total={total} />
      )}
    </DashboardLayout>
  );
}
