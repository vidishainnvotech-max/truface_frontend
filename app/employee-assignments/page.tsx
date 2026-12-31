"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { employeeAssignmentsConfig } from "@/config/admin-modules";

export default function EmployeeAssignmentsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Employee Assignments</h1>
          <p className="truncate text-xs text-foreground-muted">Department, designation, location and cost-centre assignments</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={employeeAssignmentsConfig} embedded />
    </DashboardLayout>
  );
}
