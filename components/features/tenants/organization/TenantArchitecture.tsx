"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout";
import { PageHeader, ConnectionBadge } from "@/components/common";
import { Card } from "@/components/ui/Card";
import { OrgStructureTree } from "./OrgStructureTree";
import { createOrgRenderCtx, useOrgStore } from "@/lib/org-store";
import { useAuth } from "@/context/auth-context";
import type { Tenant } from "@/types/tenants";

export interface TenantArchitectureProps {
  tenant: Tenant;
}

/**
 * Tenant architecture page: the superadmin structure builder (tree of
 * add-forms from companies down to doors). The builder writes straight to
 * the org store — everything is set up directly, no approval queue.
 */
export function TenantArchitecture({ tenant }: TenantArchitectureProps) {
  const { user } = useAuth();
  // Numeric tenant id from the login session — fall back to the tenant's own
  // numeric id. All org tables load with `?tenant_id={n}` (never the public id).
  const tenantNumericId = user?.tenant_id ?? user?.tenantId ?? tenant.numericId ?? null;
  const { rows, loading } = useOrgStore(tenant.id, tenantNumericId);
  const ctx = React.useMemo(() => createOrgRenderCtx(rows), [rows]);

  return (
    <DashboardLayout
      breadcrumbs={[{ label: "Architecture" }]}
    >
      <div className="flex flex-col gap-6">
        <PageHeader
          title={`Organization Architecture · ${tenant.name}`}
          description={`Build tenant ${tenant.code}'s structure — companies, sites, buildings, floors and access points.`}
          actions={<ConnectionBadge name="Primary Server" state="connected" />}
        />

        <Card padding="lg">
          <OrgStructureTree tenantKey={tenant.id} rows={rows} ctx={ctx} loading={loading} />
        </Card>
      </div>
    </DashboardLayout>
  );
}
