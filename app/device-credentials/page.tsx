"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { deviceCredentialsConfig } from "@/config/admin-modules";

export default function DeviceCredentialsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Device Credentials</h1>
          <p className="truncate text-xs text-foreground-muted">Certificates and keys issued to devices</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={deviceCredentialsConfig} embedded />
    </DashboardLayout>
  );
}
