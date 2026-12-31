"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { deviceModelsConfig } from "@/config/admin-modules";

export default function DeviceModelsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Device Models</h1>
          <p className="truncate text-xs text-foreground-muted">Hardware model catalog used by devices and firmware</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={deviceModelsConfig} embedded />
    </DashboardLayout>
  );
}
