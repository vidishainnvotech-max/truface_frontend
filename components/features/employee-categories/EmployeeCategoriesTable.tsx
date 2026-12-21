"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/common/DataTable";
import { SearchBar } from "@/components/common/SearchBar";
import { FilterSelect } from "@/components/common/FilterSelect";
import { RowActions, crudActions } from "@/components/common/RowActions";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import type { Column, SortState } from "@/types/table";
import type { EmployeeCategory } from "@/types/employees";

type StatusFilter = "active" | "inactive" | "all";

const riskMeta: Record<string, { label: string; tone: "neutral" | "warning" | "danger" }> = {
  standard: { label: "Standard", tone: "neutral" },
  elevated: { label: "Elevated", tone: "warning" },
  restricted: { label: "Restricted", tone: "danger" },
};

export interface EmployeeCategoriesTableProps {
  categories: EmployeeCategory[];
  loading?: boolean;
  pageSize?: number;
  onDelete?: (category: EmployeeCategory) => Promise<void> | void;
}

export function EmployeeCategoriesTable({ categories, loading, pageSize = 10, onDelete }: EmployeeCategoriesTableProps) {
  const toast = useToast();
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("all");
  const [sort, setSort] = React.useState<SortState | null>(null);
  const [page, setPage] = React.useState(1);
  const [pendingDelete, setPendingDelete] = React.useState<EmployeeCategory | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const hasFilters = search !== "" || status !== "all";
  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = categories.filter(
      (c) =>
        (!q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.categoryClass.toLowerCase().includes(q)) &&
        (status === "all" || c.status === status)
    );
    if (sort) {
      rows = [...rows].sort((a, b) => {
        const av = a[sort.key as keyof EmployeeCategory];
        const bv = b[sort.key as keyof EmployeeCategory];
        const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av ?? "").localeCompare(String(bv ?? ""));
        return sort.direction === "asc" ? cmp : -cmp;
      });
    }
    return rows;
  }, [categories, search, status, sort]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const columns: Column<EmployeeCategory>[] = [
    {
      key: "code",
      header: "Code",
      sortable: true,
      width: "160px",
      render: (c) => <span className="font-mono text-[13px] font-semibold text-foreground">{c.code}</span>,
    },
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (c) => (
        <button
          type="button"
          onClick={() => router.push(`/employee-categories/${c.id}/edit`)}
          className="font-semibold text-foreground underline-offset-2 transition-colors hover:text-cta hover:underline"
        >
          {c.name}
        </button>
      ),
    },
    {
      key: "categoryClass",
      header: "Class",
      render: (c) => <span className="text-foreground-secondary">{c.categoryClass || "—"}</span>,
    },
    {
      key: "accessRiskLevel",
      header: "Risk Level",
      render: (c) => {
        const m = riskMeta[c.accessRiskLevel] ?? riskMeta.standard;
        return (
          <Badge tone={m.tone} variant="soft">
            {m.label}
          </Badge>
        );
      },
    },
    {
      key: "attendanceRequired",
      header: "Flags",
      render: (c) => (
        <div className="flex flex-wrap gap-1">
          {c.attendanceRequired && (
            <Badge tone="info" variant="soft">
              Attendance
            </Badge>
          )}
          {c.shiftEligible && (
            <Badge tone="primary" variant="soft">
              Shift
            </Badge>
          )}
          {c.overtimeEligible && (
            <Badge tone="accent" variant="soft">
              Overtime
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (c) => (
        <Badge tone={c.status === "active" ? "success" : "danger"} variant="text">
          {c.status === "active" ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (c) => (
        <RowActions
          actions={[
            ...crudActions({
              editHref: `/employee-categories/${c.id}/edit`,
              onDelete: onDelete ? () => setPendingDelete(c) : undefined,
            }),
          ]}
        />
      ),
    },
  ];

  const confirmDelete = async () => {
    if (!pendingDelete || !onDelete) return;
    const target = pendingDelete;
    setDeleting(true);
    try {
      await onDelete(target);
      toast.success(`Category "${target.code}" deleted`);
      setPendingDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete category.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <DataTable<EmployeeCategory>
        columns={columns}
        data={paged}
        rowKey={(c) => c.id}
        loading={loading}
        sort={sort}
        onSortChange={setSort}
        emptyTitle="No categories found"
        emptyDescription="Create an employee category to classify workers by role and access needs."
        emptyAction={
          <Button variant="secondary" leftIcon={<Plus className="h-4 w-4" />} href="/employee-categories/new">
            Add Category
          </Button>
        }
        pagination={{ page, pageSize, total: filtered.length, onPageChange: setPage }}
        toolbar={
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-72">
              <SearchBar
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Search code, name, or class…"
                inputSize="sm"
              />
            </div>
            <FilterSelect<StatusFilter>
              label="Status"
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
              options={[
                { label: "All", value: "all" },
                { label: "Active", value: "active" },
                { label: "Inactive", value: "inactive" },
              ]}
            />
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className={cn(
                  "inline-flex h-8 items-center rounded-md px-2 text-xs font-semibold text-cta transition-colors hover:text-cta-hover hover:underline"
                )}
              >
                Clear Filters
              </button>
            )}
            <div className="ml-auto">
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} href="/employee-categories/new" className="h-9 px-4">
                Add Category
              </Button>
            </div>
          </div>
        }
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        tone="danger"
        title={`Delete ${pendingDelete?.name ?? "category"}?`}
        description="This permanently removes the employee category. Employees assigned to it may lose their classification."
        confirmText={pendingDelete?.code}
        confirmLabel="Delete category"
      />
    </>
  );
}
