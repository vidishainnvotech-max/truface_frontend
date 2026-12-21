"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeesTable } from "@/components/features/employees";
import { EmployeesPageTitle, EmployeesHeaderActions, EmployeesGlobalSearch } from "@/components/features/employees";
import { deleteEmployee, listEmployees } from "@/lib/api/employees";
import { useToast } from "@/components/ui/Toast";
import type { Employee } from "@/types/employees";

export default function EmployeesPage() {
  const toast = useToast();
  const [employees, setEmployees] = React.useState<Employee[]>([]);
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
      <EmployeesTable employees={employees} loading={loading} onDelete={handleDelete} />
    </DashboardLayout>
  );
}
