"use client";

import { TenantArchitecture } from "@/components/features/tenants";
import { useFirstTenant } from "@/lib/use-first-tenant";

export default function ArchitecturePage() {
  const tenant = useFirstTenant();
  return <TenantArchitecture tenant={tenant} />;
}
