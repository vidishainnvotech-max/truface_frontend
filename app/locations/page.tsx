"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { enc, rowId } from "@/lib/api/admin";
import { locationsConfig } from "@/config/admin-modules";

export default function LocationsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Locations</h1>
          <p className="truncate text-xs text-foreground-muted">Work locations with geofence and attendance settings</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace
        config={{
          ...locationsConfig,
          linkAction: {
            label: "Tracking",
            href: (row) => `/locations/${enc(rowId(row))}/tracking`,
          },
        }}
        embedded
      />
    </DashboardLayout>
  );
}
