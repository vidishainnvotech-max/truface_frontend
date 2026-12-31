"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { shiftAssignmentsConfig, shiftsConfig } from "@/config/admin-modules";

export default function ShiftsPage() {
  const [tab, setTab] = React.useState("definitions");
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Shifts</h1>
          <p className="truncate text-xs text-foreground-muted">Shift definitions and employee assignments</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "definitions", label: "Definitions" },
          { value: "assignments", label: "Assignments" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "definitions" && <AdminEntityWorkspace config={shiftsConfig} embedded />}
      {tab === "assignments" && <AdminEntityWorkspace config={shiftAssignmentsConfig} embedded />}
    </DashboardLayout>
  );
}
