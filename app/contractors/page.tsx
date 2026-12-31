"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { contractorsConfig } from "@/config/admin-modules";

export default function ContractorsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Contractors</h1>
          <p className="truncate text-xs text-foreground-muted">Contractor companies, workers and assignments</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={contractorsConfig} embedded />
    </DashboardLayout>
  );
}
