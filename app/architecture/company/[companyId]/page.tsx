"use client";

import * as React from "react";
import { notFound, useParams } from "next/navigation";
import { OrgCompanyWorkspace } from "@/components/features/tenants";
import { useFirstTenant } from "@/lib/use-first-tenant";

function CompanyWorkspaceContent() {
  const { companyId } = useParams<{ companyId: string }>();
  const tenant = useFirstTenant();
  if (!companyId) notFound();

  return <OrgCompanyWorkspace tenant={tenant} companyId={companyId} />;
}

export default function CompanyWorkspacePage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <CompanyWorkspaceContent />
    </React.Suspense>
  );
}
