"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { contractorsAdmin, type Row } from "@/lib/api/admin";
import { contractorAssignmentsConfig, contractorWorkersConfig } from "@/config/admin-modules";

export default function ContractorDetailPage() {
  const params = useParams<{ id: string }>();
  const contractorId = params.id ?? "";
  const [tab, setTab] = React.useState("workers");
  const [contractor, setContractor] = React.useState<Row | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    contractorsAdmin
      .get(contractorId)
      .then((row) => {
        if (!cancelled) setContractor(row);
      })
      .catch(() => {
        if (!cancelled) setContractor(null);
      });
    return () => {
      cancelled = true;
    };
  }, [contractorId]);

  const tenantQuery = contractor?.tenant_id ? { tenant_id: contractor.tenant_id as number } : undefined;

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">
            {typeof contractor?.legal_name === "string" ? contractor.legal_name : "Contractor"}
          </h1>
          <p className="truncate text-xs text-foreground-muted">
            {typeof contractor?.contractor_code === "string" ? contractor.contractor_code : contractorId}
          </p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
      headerActions={
        <Button variant="outline" size="sm" href="/contractors">
          Back to contractors
        </Button>
      }
    >
      {contractor && (
        <pre className="overflow-auto rounded-lg border border-border bg-surface p-4 text-xs">
          {JSON.stringify(contractor, null, 2)}
        </pre>
      )}
      <Tabs
        items={[
          { value: "workers", label: "Workers" },
          { value: "assignments", label: "Assignments" },
          { value: "history", label: "History" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "workers" && (
        <AdminEntityWorkspace config={contractorWorkersConfig} embedded parentId={contractorId} extraQuery={tenantQuery} />
      )}
      {tab === "assignments" && (
        <AdminEntityWorkspace config={contractorAssignmentsConfig} embedded parentId={contractorId} extraQuery={tenantQuery} />
      )}
      {tab === "history" && (
        <AdminEntityWorkspace
          config={{
            title: "Contractor History",
            endpoint: `/admin/contractors/${encodeURIComponent(contractorId)}/history`,
            fields: [],
            readOnly: true,
            hideSearch: true,
          }}
          embedded
          extraQuery={tenantQuery}
        />
      )}
    </DashboardLayout>
  );
}
