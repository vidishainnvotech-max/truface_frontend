"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { EmployeeGroupForm } from "@/components/features/employee-groups";
import { getEmployeeGroup, updateEmployeeGroup } from "@/lib/api/employee-groups";
import { ApiError } from "@/lib/api/errors";
import type { EmployeeGroup, EmployeeGroupFormValues } from "@/types/employees";

function EditEmployeeGroupContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [group, setGroup] = React.useState<EmployeeGroup | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    getEmployeeGroup(params.id)
      .then((g) => {
        if (!cancelled) setGroup(g);
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err instanceof ApiError && err.status === 404;
        setError(notFound ? null : err instanceof Error ? err.message : "Failed to load group.");
        if (notFound) setGroup(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  const handleSubmit = async (values: EmployeeGroupFormValues) => {
    await updateEmployeeGroup(params.id, values);
    router.push("/employee-groups");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (!group) {
    return (
      <DashboardLayout
        guarded={false}
        header={
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight text-foreground">Edit Employee Group</h1>
            <p className="truncate text-xs text-foreground-muted">Group not found</p>
          </div>
        }
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title={error ? "Failed to load group" : "Group not found"}
          description={error ?? `No employee group exists with ID "${params.id}". It may have been removed.`}
          action={
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/employee-groups">
              Back to Groups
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
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Edit Employee Group</h1>
          <p className="truncate text-xs text-foreground-muted">
            Editing: {group.name} • {group.code}
          </p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <EmployeeGroupForm mode="edit" group={group} onSubmit={handleSubmit} />
    </DashboardLayout>
  );
}

export default function EditEmployeeGroupPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
        </div>
      }
    >
      <EditEmployeeGroupContent />
    </React.Suspense>
  );
}
