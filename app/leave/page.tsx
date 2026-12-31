"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { leaveAdmin, referenceOptions, type Row } from "@/lib/api/admin";
import { leaveRequestsConfig, leaveTypesConfig } from "@/config/admin-modules";

function BalancePreview() {
  const toast = useToast();
  const [employees, setEmployees] = React.useState<{ value: string; label: string }[]>([]);
  const [leaveTypes, setLeaveTypes] = React.useState<{ value: string; label: string }[]>([]);
  const [employeeId, setEmployeeId] = React.useState("");
  const [leaveTypeId, setLeaveTypeId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [result, setResult] = React.useState<Row | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    referenceOptions("employees")
      .then((opts) => setEmployees(opts.map((o) => ({ value: o.value, label: o.label }))))
      .catch(() => setEmployees([]));
    referenceOptions("leave-types")
      .then((opts) => setLeaveTypes(opts.map((o) => ({ value: o.value, label: o.label }))))
      .catch(() => setLeaveTypes([]));
  }, []);

  const preview = async () => {
    if (!employeeId || !leaveTypeId || !startDate || !endDate) {
      toast.error("Employee, leave type and both dates are required.");
      return;
    }
    setBusy(true);
    try {
      const data = await leaveAdmin.balancePreview({
        employee_public_id: employeeId,
        leave_type_public_id: leaveTypeId,
        start_date: startDate,
        end_date: endDate,
      });
      setResult(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Balance preview failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Leave Balance Preview</h2>
        <p className="text-sm text-foreground-muted">Check eligible days before applying (PDF #265).</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Employee</span>
          <Select options={employees} value={employeeId} onChange={setEmployeeId} placeholder="Select employee" />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Leave Type</span>
          <Select options={leaveTypes} value={leaveTypeId} onChange={setLeaveTypeId} placeholder="Select type" />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Start Date</span>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">End Date</span>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
        <div className="flex items-end">
          <Button onClick={() => void preview()} loading={busy} className="w-full sm:w-auto">
            Preview
          </Button>
        </div>
      </div>
      {result && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(["credit", "carry", "approved", "pending", "available", "days"] as const).map((key) => (
            <div key={key} className="rounded-md bg-surface-muted px-3 py-2">
              <p className="text-xs capitalize text-foreground-muted">{key}</p>
              <p className="text-lg font-semibold text-foreground">{String(result[key] ?? "—")}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function LeavePage() {
  const [tab, setTab] = React.useState("requests");
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Leave</h1>
          <p className="truncate text-xs text-foreground-muted">Leave requests, types, holidays and balances</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "requests", label: "Requests" },
          { value: "types", label: "Types" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "requests" && (
        <>
          <BalancePreview />
          <AdminEntityWorkspace config={leaveRequestsConfig} embedded />
        </>
      )}
      {tab === "types" && <AdminEntityWorkspace config={leaveTypesConfig} embedded />}
    </DashboardLayout>
  );
}
