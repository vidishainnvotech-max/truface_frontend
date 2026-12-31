"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { firmwareConfig } from "@/config/admin-modules";

export default function FirmwarePage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Firmware Packages</h1>
          <p className="truncate text-xs text-foreground-muted">Upload, approve, release or revoke firmware</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={firmwareConfig} embedded />
    </DashboardLayout>
  );
}
