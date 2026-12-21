"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeeCategoriesTable } from "@/components/features/employee-categories";
import { deleteEmployeeCategory, listEmployeeCategories } from "@/lib/api/employee-categories";
import { useToast } from "@/components/ui/Toast";
import type { EmployeeCategory } from "@/types/employees";

export default function EmployeeCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = React.useState<EmployeeCategory[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    listEmployeeCategories()
      .then(({ categories: rows }) => {
        if (!cancelled) {
          setCategories(rows);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load categories.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const handleDelete = async (category: EmployeeCategory) => {
    await deleteEmployeeCategory(category.id);
    setCategories((prev) => prev.filter((c) => c.id !== category.id));
  };

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Employee Categories</h1>
          <p className="truncate text-xs text-foreground-muted">
            Classify workers by role, attendance rules, and access risk
          </p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              setTick((t) => t + 1);
              toast.info("Retrying…");
            }}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}
      <EmployeeCategoriesTable categories={categories} loading={loading} onDelete={handleDelete} />
    </DashboardLayout>
  );
}
