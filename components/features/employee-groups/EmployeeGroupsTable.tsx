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
import { cn, formatDate } from "@/lib/utils";
import type { Column, SortState } from "@/types/table";
import type { EmployeeGroup } from "@/types/employees";

type StatusFilter = "active" | "inactive" | "all";

const groupTypeTones: Record<string, "info" | "primary" | "accent" | "neutral"> = {
  general: "neutral",
  department: "info",
  project: "primary",
  shift: "accent",
  custom: "neutral",
};

export interface EmployeeGroupsTableProps {
  groups: EmployeeGroup[];
  loading?: boolean;
  pageSize?: number;
  onDelete?: (group: EmployeeGroup) => Promise<void> | void;
}

export function EmployeeGroupsTable({ groups, loading, pageSize = 10, onDelete }: EmployeeGroupsTableProps) {
  const toast = useToast();
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("all");
  const [sort, setSort] = React.useState<SortState | null>(null);
  const [page, setPage] = React.useState(1);
  const [pendingDelete, setPendingDelete] = React.useState<EmployeeGroup | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const hasFilters = search !== "" || status !== "all";
  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setPage(1);
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = groups.filter(
      (g) =>
        (!q ||
          g.code.toLowerCase().includes(q) ||
          g.name.toLowerCase().includes(q) ||
          g.externalCode.toLowerCase().includes(q)) &&
        (status === "all" || g.status === status)
    );
    if (sort) {
      rows = [...rows].sort((a, b) => {
        const av = a[sort.key as keyof EmployeeGroup];
        const bv = b[sort.key as keyof EmployeeGroup];
        const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av ?? "").localeCompare(String(bv ?? ""));
        return sort.direction === "asc" ? cmp : -cmp;
      });
    }
    return rows;
  }, [groups, search, status, sort]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const columns: Column<EmployeeGroup>[] = [
    {
      key: "code",
      header: "Code",
      sortable: true,
      width: "130px",
      render: (g) => <span className="font-mono text-[13px] font-semibold text-foreground">{g.code}</span>,
    },
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (g) => (
        <button
          type="button"
          onClick={() => router.push(`/employee-groups/${g.id}/edit`)}
          className="font-semibold text-foreground underline-offset-2 transition-colors hover:text-cta hover:underline"
        >
          {g.name}
        </button>
      ),
    },
    {
      key: "groupType",
      header: "Type",
      render: (g) => (
        <Badge tone={groupTypeTones[g.groupType] ?? "neutral"} variant="soft">
          {g.groupType}
        </Badge>
      ),
    },
    {
      key: "externalCode",
      header: "External Code",
      render: (g) => <span className="text-foreground-secondary">{g.externalCode || "—"}</span>,
    },
    {
      key: "sortOrder",
      header: "Sort",
      sortable: true,
      align: "right",
      className: "tabular-nums text-foreground-secondary",
    },
    {
      key: "effectiveFrom",
      header: "Effective From",
      render: (g) => (
        <span className="text-foreground-secondary">{g.effectiveFrom ? formatDate(g.effectiveFrom) : "—"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (g) => (
        <Badge tone={g.status === "active" ? "success" : "danger"} variant="text">
          {g.status === "active" ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (g) => (
        <RowActions
          actions={crudActions({
            editHref: `/employee-groups/${g.id}/edit`,
            onDelete: onDelete ? () => setPendingDelete(g) : undefined,
          })}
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
      toast.success(`Group "${target.code}" deleted`);
      setPendingDelete(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete group.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <DataTable<EmployeeGroup>
        columns={columns}
        data={paged}
        rowKey={(g) => g.id}
        loading={loading}
        sort={sort}
        onSortChange={setSort}
        emptyTitle="No groups found"
        emptyDescription="Create an employee group to organise workers into teams, shifts, or departments."
        emptyAction={
          <Button variant="secondary" leftIcon={<Plus className="h-4 w-4" />} href="/employee-groups/new">
            Add Group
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
                placeholder="Search code, name, or external code…"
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
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} href="/employee-groups/new" className="h-9 px-4">
                Add Group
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
        title={`Delete ${pendingDelete?.name ?? "group"}?`}
        description="This permanently removes the employee group. Members keep their profiles but lose this grouping."
        confirmText={pendingDelete?.code}
        confirmLabel="Delete group"
      />
    </>
  );
}
