"use client";

import * as React from "react";
import { notFound, useParams } from "next/navigation";
import { OrgRecordDetail } from "@/components/features/tenants";
import { orgEntityConfigs } from "@/config/organization";
import { useFirstTenant } from "@/lib/use-first-tenant";
import type { OrgEntityKey } from "@/types/organization";

function OrgRecordContent() {
  const { entity, recordId } = useParams<{ entity: string; recordId: string }>();
  const tenant = useFirstTenant();
  if (!recordId || !(entity in orgEntityConfigs)) notFound();

  return (
    <OrgRecordDetail tenant={tenant} entity={entity as OrgEntityKey} recordId={recordId} />
  );
}

export default function OrgRecordPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <OrgRecordContent />
    </React.Suspense>
  );
}
