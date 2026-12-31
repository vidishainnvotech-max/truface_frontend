"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { costCentresConfig } from "@/config/admin-modules";

export default function CostCentresPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Cost Centres</h1>
          <p className="truncate text-xs text-foreground-muted">Manage cost centres across the organisation</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={costCentresConfig} embedded />
    </DashboardLayout>
  );
}
