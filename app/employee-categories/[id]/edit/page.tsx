"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { EmployeeCategoryForm } from "@/components/features/employee-categories";
import { getEmployeeCategory, updateEmployeeCategory } from "@/lib/api/employee-categories";
import { ApiError } from "@/lib/api/errors";
import type { EmployeeCategory, EmployeeCategoryFormValues } from "@/types/employees";

function EditEmployeeCategoryContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [category, setCategory] = React.useState<EmployeeCategory | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    getEmployeeCategory(params.id)
      .then((c) => {
        if (!cancelled) setCategory(c);
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && err.status === 404;
        setError(notFound ? null : err instanceof Error ? err.message : "Failed to load category.");
        if (notFound) setCategory(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  const handleSubmit = async (values: EmployeeCategoryFormValues) => {
    await updateEmployeeCategory(params.id, values);
    router.push("/employee-categories");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (!category) {
    return (
      <DashboardLayout
        guarded={false}
        header={
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-foreground">Edit Employee Category</h1>
            <p className="truncate text-xs text-foreground-muted">Category not found</p>
          </div>
        }
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title={error ? "Failed to load category" : "Category not found"}
          description={error ?? `No employee category exists with ID "${params.id}". It may have been removed.`}
          action={
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/employee-categories">
              Back to Categories
            </Button>
          }
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Edit Employee Category</h1>
          <p className="truncate text-xs text-foreground-muted">
            Editing: {category.name} • {category.code}
          </p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <EmployeeCategoryForm mode="edit" category={category} onSubmit={handleSubmit} />
    </DashboardLayout>
  );
}

export default function EditEmployeeCategoryPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <EditEmployeeCategoryContent />
    </React.Suspense>
  );
}
