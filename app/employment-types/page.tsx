"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { employmentTypesConfig } from "@/config/admin-modules";

export default function EmploymentTypesPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Employment Types</h1>
          <p className="truncate text-xs text-foreground-muted">Full-time, contract and other employment classes</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={employmentTypesConfig} embedded />
    </DashboardLayout>
  );
}
