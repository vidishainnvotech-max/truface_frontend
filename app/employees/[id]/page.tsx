"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, FolderOpen, Pencil } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { useEmployee } from "@/lib/api/employees";
import type { Employee } from "@/types/employees";

function fmt(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function EmployeeDetailContent() {
  const params = useParams<{ id: string }>();
  const { employee, loading, notFound, error } = useEmployee(params.id);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (notFound || !employee) {
    return (
      <DashboardLayout
        guarded={false}
        header={
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-foreground">Employee Details</h1>
            <p className="truncate text-xs text-foreground-muted">Employee not found</p>
          </div>
        }
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title={error ? "Failed to load employee" : "Employee not found"}
          description={error ?? `No employee exists with ID "${params.id}". It may have been removed.`}
          action={
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/employees">
              Back to Employees
            </Button>
          }
        />
      </DashboardLayout>
    );
  }

  const e: Employee = employee;
  const rows: [string, unknown][] = [
    ["Employee Code", e.employeeCode],
    ["Email", e.email],
    ["Status", e.status],
    ["Company ID", e.companyId],
    ["Tenant ID", e.tenantId],
    ["Payroll Code", e.payrollCode],
    ["Legacy Biometric Code", e.legacyBiometricCode],
    ["Source System", e.sourceSystem],
    ["Source Reference", e.sourceReference],
    ["Joining Date", e.joiningDate],
    ["Confirmation Date", e.confirmationDate],
    ["Probation End", e.probationEndDate],
    ["Resignation Submitted", e.resignationSubmittedDate],
    ["Last Working Date", e.lastWorkingDate],
    ["Separation Reason", e.separationReasonCode],
    ["Category", e.categoryName],
    ["Group", e.groupName],
    ["Attendance Enabled", e.attendanceEnabled],
    ["Access Control Enabled", e.accessControlEnabled],
    ["Mobile Attendance Enabled", e.mobileAttendanceEnabled],
  ];

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">{e.fullName}</h1>
          <p className="truncate text-xs text-foreground-muted">
            {e.employeeCode || e.id} · {e.email}
          </p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
      headerActions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" leftIcon={<FolderOpen className="h-4 w-4" />} href="/employee-records">
            Employee records
          </Button>
          <Button size="sm" leftIcon={<Pencil className="h-4 w-4" />} href={`/employees/${encodeURIComponent(e.id)}/edit`}>
            Edit employee
          </Button>
        </div>
      }
    >
      <Card padding="lg">
        <h2 className="mb-4 text-base font-semibold text-primary">Employee details</h2>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs uppercase tracking-wide text-foreground-muted">{label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-foreground">{fmt(value)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 border-t border-border pt-4 text-sm text-foreground-muted">
          Profile, addresses, contacts, documents, face reference, assignments and tracking are managed under{" "}
          <a className="font-medium text-secondary hover:underline" href="/employee-records">
            Employee Records
          </a>
          .
        </p>
      </Card>
    </DashboardLayout>
  );
}

export default function EmployeeDetailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <EmployeeDetailContent />
    </React.Suspense>
  );
}
