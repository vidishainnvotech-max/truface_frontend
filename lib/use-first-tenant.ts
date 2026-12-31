"use client";

import * as React from "react";
import { listTenants } from "@/lib/api/tenants";
import { mockTenants } from "@/lib/mock-data";
import type { Tenant } from "@/types/tenants";

/**
 * First tenant from GET /tenants (PDF #1), falling back to the seed tenant
 * while loading or when the list is unavailable. The org store overrides
 * this with the session tenant id when present.
 */
export function useFirstTenant(): Tenant {
  const [tenant, setTenant] = React.useState<Tenant>(mockTenants[0]);
  React.useEffect(() => {
    let cancelled = false;
    listTenants()
      .then(({ tenants }) => {
        if (!cancelled && tenants[0]) setTenant(tenants[0]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return tenant;
}
