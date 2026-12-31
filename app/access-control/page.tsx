"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import {
  accessGroupsConfig,
  accessPoliciesConfig,
  accessSchedulesConfig,
  employeeAccessAssignmentsConfig,
} from "@/config/admin-modules";

export default function AccessControlPage() {
  const [tab, setTab] = React.useState("groups");
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Access Control</h1>
          <p className="truncate text-xs text-foreground-muted">Groups, policies, schedules and employee assignments</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "groups", label: "Groups" },
          { value: "policies", label: "Policies" },
          { value: "schedules", label: "Schedules" },
          { value: "assignments", label: "Employee Assignments" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "groups" && <AdminEntityWorkspace config={accessGroupsConfig} embedded />}
      {tab === "policies" && <AdminEntityWorkspace config={accessPoliciesConfig} embedded />}
      {tab === "schedules" && <AdminEntityWorkspace config={accessSchedulesConfig} embedded />}
      {tab === "assignments" && <AdminEntityWorkspace config={employeeAccessAssignmentsConfig} embedded />}
    </DashboardLayout>
  );
}
