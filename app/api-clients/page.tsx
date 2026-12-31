"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { apiClientsConfig } from "@/config/admin-modules";

export default function ApiClientsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">API Clients</h1>
          <p className="truncate text-xs text-foreground-muted">OAuth clients — secrets are shown once on create/rotate</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace config={apiClientsConfig} embedded />
    </DashboardLayout>
  );
}
