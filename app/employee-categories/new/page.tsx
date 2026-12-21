"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeeCategoryForm } from "@/components/features/employee-categories";
import { createEmployeeCategory } from "@/lib/api/employee-categories";
import type { EmployeeCategoryFormValues } from "@/types/employees";

export default function NewEmployeeCategoryPage() {
  const router = useRouter();

  const handleSubmit = async (values: EmployeeCategoryFormValues) => {
    await createEmployeeCategory(values);
    router.push("/employee-categories");
    router.refresh();
  };

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Add Employee Category</h1>
          <p className="truncate text-xs text-foreground-muted">Create a new workforce classification</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <EmployeeCategoryForm mode="create" onSubmit={handleSubmit} />
    </DashboardLayout>
  );
}
