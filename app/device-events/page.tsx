"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { deviceEventsConfig } from "@/config/admin-modules";

export default function DeviceEventsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Device Events</h1>
          <p className="truncate text-xs text-foreground-muted">Telemetry and alert events reported by devices</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={deviceEventsConfig} embedded />
    </DashboardLayout>
  );
}
