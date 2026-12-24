"use client";

import { TenantArchitecture } from "@/components/features/tenants";
import { mockTenants } from "@/lib/mock-data";

export default function ArchitecturePage() {
  return <TenantArchitecture tenant={mockTenants[0]} />;
}
