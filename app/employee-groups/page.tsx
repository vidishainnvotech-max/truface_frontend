"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { EmployeeGroupsTable } from "@/components/features/employee-groups";
import { deleteEmployeeGroup, listEmployeeGroups } from "@/lib/api/employee-groups";
import { useToast } from "@/components/ui/Toast";
import type { EmployeeGroup } from "@/types/employees";

export default function EmployeeGroupsPage() {
  const toast = useToast();
  const [groups, setGroups] = React.useState<EmployeeGroup[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    listEmployeeGroups()
      .then(({ groups: rows }) => {
        if (!cancelled) {
          setGroups(rows);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load groups.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const handleDelete = async (group: EmployeeGroup) => {
    await deleteEmployeeGroup(group.id);
    setGroups((prev) => prev.filter((g) => g.id !== group.id));
  };

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Employee Groups</h1>
          <p className="truncate text-xs text-foreground-muted">
            Organise workers into teams, departments, and shift groups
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
      <EmployeeGroupsTable groups={groups} loading={loading} onDelete={handleDelete} />
    </DashboardLayout>
  );
}
