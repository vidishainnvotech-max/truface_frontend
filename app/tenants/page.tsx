"use client";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { rowId } from "@/lib/api/admin";
import { tenantsConfig } from "@/config/admin-modules";

export default function TenantsPage() {
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Tenants</h1>
          <p className="truncate text-xs text-foreground-muted">Tenants list and tenant user creation (PDF #1–2, #381)</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <AdminEntityWorkspace
        config={{
          ...tenantsConfig,
          rowActions: [
            {
              label: "Create User",
              fields: [
                { key: "username", label: "Username", required: true },
                { key: "name", label: "Name", required: true },
                { key: "email", label: "Email", type: "email", required: true },
                { key: "password", label: "Password", type: "password", required: true },
                { key: "password_confirmation", label: "Confirm Password", type: "password", required: true },
                { key: "role_ids", label: "Role IDs", type: "json", required: true, defaultValue: "[1]" },
              ],
              path: (row) => `/tenants/${rowId(row)}/users`,
            },
          ],
        }}
        embedded
      />
    </DashboardLayout>
  );
}
