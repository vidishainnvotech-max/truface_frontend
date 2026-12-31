"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { deviceEventsConfig } from "@/config/admin-modules";

/** Logs are device telemetry events (PDF #160–161) — there is no audit-log endpoint in the API. */
export default function LogsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Logs</h1>
          <p className="truncate text-xs text-foreground-muted">Device events reported by terminals and scanners</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={deviceEventsConfig} embedded />
    </DashboardLayout>
  );
}
