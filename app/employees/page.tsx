"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeesTable } from "@/components/features/employees";
import { EmployeesPageTitle, EmployeesHeaderActions, EmployeesGlobalSearch } from "@/components/features/employees";
import { deleteEmployee, listEmployees } from "@/lib/api/employees";
import { listEmployeeCategories } from "@/lib/api/employee-categories";
import { listEmployeeGroups } from "@/lib/api/employee-groups";
import { useToast } from "@/components/ui/Toast";
import type { Employee } from "@/types/employees";
import type { SelectOption } from "@/types/ui";

export default function EmployeesPage() {
  const toast = useToast();
  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [categoryOptions, setCategoryOptions] = React.useState<SelectOption[]>([]);
  const [groupOptions, setGroupOptions] = React.useState<SelectOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    listEmployees()
      .then(({ employees: rows }) => {
        if (!cancelled) {
          setEmployees(rows);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load employees.");
          setLoading(false);
        }
      });
    // Filter options — failures just leave the filters to the values
    // already present on the employee rows.
    listEmployeeCategories()
      .then(({ categories }) => {
        if (!cancelled)
          setCategoryOptions(categories.map((c) => ({ label: c.code ? `${c.code} · ${c.name}` : c.name, value: c.id })));
      })
      .catch(() => {});
    listEmployeeGroups()
      .then(({ groups }) => {
        if (!cancelled)
          setGroupOptions(groups.map((g) => ({ label: g.code ? `${g.code} · ${g.name}` : g.name, value: g.id })));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setTick((t) => t + 1);
    toast.info("Retrying…");
  };

  const handleDelete = async (employee: Employee) => {
    await deleteEmployee(employee.id);
    setEmployees((prev) => prev.filter((e) => e.id !== employee.id));
  };

  return (
    <DashboardLayout
      guarded={false}
      header={
        <EmployeesPageTitle
          title="Employees"
          subtitle="Manage workforce profiles, assignments, and security verification levels for workers"
        />
      }
      headerActions={<EmployeesHeaderActions />}
      width="full"
      className="space-y-5 pb-4"
    >
      <EmployeesGlobalSearch />
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}
      <EmployeesTable
        employees={employees}
        loading={loading}
        onDelete={handleDelete}
        categoryOptions={categoryOptions}
        groupOptions={groupOptions}
      />
    </DashboardLayout>
  );
}
