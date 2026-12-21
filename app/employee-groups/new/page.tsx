"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeeGroupForm } from "@/components/features/employee-groups";
import { createEmployeeGroup } from "@/lib/api/employee-groups";
import type { EmployeeGroupFormValues } from "@/types/employees";

export default function NewEmployeeGroupPage() {
  const router = useRouter();

  const handleSubmit = async (values: EmployeeGroupFormValues) => {
    await createEmployeeGroup(values);
    router.push("/employee-groups");
    router.refresh();
  };

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Add Employee Group</h1>
          <p className="truncate text-xs text-foreground-muted">Create a new workforce grouping</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <EmployeeGroupForm mode="create" onSubmit={handleSubmit} />
    </DashboardLayout>
  );
}
