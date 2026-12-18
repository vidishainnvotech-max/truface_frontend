"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AuditLogTable, LogsHeaderActions, LogsPageTitle } from "@/components/features/logs";

export default function LogsPage() {
  return (
    <DashboardLayout
      guarded={false}
      header={
        <LogsPageTitle
          title="System Activity Logs"
          subtitle="Audit trail of security interventions and administrator commands"
        />
      }
      headerActions={<LogsHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <AuditLogTable />
    </DashboardLayout>
  );
}
