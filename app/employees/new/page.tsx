"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeeForm, EmployeesPageTitle, EmployeesHeaderActions, EmployeesGlobalSearch } from "@/components/features/employees";
import { createEmployee } from "@/lib/api/employees";
import type { EmployeeFormValues } from "@/types/employees";

export default function NewEmployeePage() {
  const router = useRouter();

  const handleSubmit = async (values: EmployeeFormValues) => {
    await createEmployee(values);
    router.push("/employees");
    router.refresh();
  };

  return (
    <DashboardLayout
      guarded={false}
      header={<EmployeesPageTitle title="Add Employee" subtitle="Create a new workforce profile" />}
      headerActions={<EmployeesHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <EmployeesGlobalSearch />
      <EmployeeForm mode="create" onSubmit={handleSubmit} />
    </DashboardLayout>
  );
}
