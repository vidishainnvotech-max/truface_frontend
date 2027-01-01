"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { FilterSelect } from "@/components/common/FilterSelect";
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { listVisits } from "@/lib/api/visits";
import { listEmployees } from "@/lib/api/employees";
import { listLocations } from "@/lib/api/locations";
import { useAuth } from "@/context/auth-context";
import type { Visit } from "@/types/visits";

const STATUS_META: Record<string, { label: string; tone: "neutral" | "warning" | "success" | "danger" | "info" }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending_approval: { label: "Pending Approval", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  checked_in: { label: "Checked In", tone: "info" },
  checked_out: { label: "Checked Out", tone: "neutral" },
};

function fmtDateTime(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function VisitsPage() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const [visits, setVisits] = React.useState<Visit[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      // Enrichment maps (best effort — failures keep raw ids).
      let hostNames = new Map<string, string>();
      let locationNames = new Map<string, string>();
      try {
        const { employees } = await listEmployees();
        hostNames = new Map(employees.map((e) => [e.id, e.fullName]));
      } catch {
        hostNames = new Map();
      }
      try {
        const locs = await listLocations("", tenantNumericId);
        locationNames = new Map(
          locs.map((l) => [String(l.public_id ?? l.id ?? ""), String(l.name ?? l.code ?? "")])
        );
      } catch {
        locationNames = new Map();
      }
      try {
        const { visits: rows } = await listVisits(tenantNumericId);
        if (!cancelled) {
          setVisits(
            rows.map((v) => ({
              ...v,
              hostEmployeeName: v.hostEmployeeName || hostNames.get(v.hostEmployeePublicId),
              locationName: v.locationName || locationNames.get(v.locationPublicId),
            }))
          );
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load visits.");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tick, tenantNumericId]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setTick((t) => t + 1);
    toast.info("Retrying…");
  };

  const statusOptions = React.useMemo(() => {
    const uniq = [...new Set(visits.map((v) => v.visitStatus).filter(Boolean))];
    return [
      { label: "All Statuses", value: "all" },
      ...uniq.map((s) => ({ label: STATUS_META[s]?.label ?? s, value: s })),
    ];
  }, [visits]);

  const filtered = visits.filter((v) => {
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      v.visitorFullName.toLowerCase().includes(q) ||
      (v.hostEmployeeName ?? "").toLowerCase().includes(q) ||
      v.purposeCode.toLowerCase().includes(q) ||
      v.purposeDescription.toLowerCase().includes(q);
    return matchesQuery && (status === "all" || v.visitStatus === status);
  });

  return (
    <DashboardLayout
      guarded={false}
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Visitor Management</h1>
          <p className="truncate text-xs text-foreground-muted">
            Track everyone visiting employees, clients or others in the company — from preregistration to check-out
          </p>
        </div>
      }
      headerActions={
        <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} href="/visits/new">
          New Visit
        </Button>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          <span>{error}</span>
          <button type="button" onClick={retry} className="font-semibold underline underline-offset-2">
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-80">
          <Input
            leftIcon={<Search />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search visitor, host or purpose…"
            className="h-9 pl-9 text-sm"
            aria-label="Search visits"
          />
        </div>
        <FilterSelect label="Status" value={status} onChange={setStatus} options={statusOptions} />
      </div>

      <Card padding="none">
        {loading && visits.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No visits found"
            description="No visitor activity matches the current filters — preregister the first visit."
            action={
              <Button variant="secondary" leftIcon={<Plus className="h-3.5 w-3.5" />} href="/visits/new">
                New Visit
              </Button>
            }
            compact
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-border bg-row-alt text-[11px] uppercase tracking-wider text-subheading">
                  <th className="px-5 py-3 font-semibold">Visitor</th>
                  <th className="px-5 py-3 font-semibold">Host Employee</th>
                  <th className="px-5 py-3 font-semibold">Location</th>
                  <th className="px-5 py-3 font-semibold">Purpose</th>
                  <th className="px-5 py-3 font-semibold">Planned Window</th>
                  <th className="px-5 py-3 font-semibold">Escort</th>
                  <th className="px-5 py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((v) => {
                  const meta = STATUS_META[v.visitStatus] ?? { label: v.visitStatus, tone: "neutral" as const };
                  return (
                    <tr
                      key={v.id}
                      className="cursor-pointer transition-colors hover:bg-surface-muted"
                      onClick={() => router.push(`/visits/${v.id}`)}
                    >
                      <td className="px-5 py-3">
                        <div className="min-w-0 leading-tight">
                          <p className="truncate text-[13px] font-semibold text-foreground">{v.visitorFullName}</p>
                          <p className="truncate text-[11px] text-foreground-muted">{v.visitorMobile || v.visitorEmail}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">
                        {v.hostEmployeeName || v.hostEmployeePublicId || "—"}
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">
                        {v.locationName || v.locationPublicId || "—"}
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">
                        <span className="font-medium text-foreground">{v.purposeCode || "—"}</span>
                        {v.purposeDescription && <span className="block text-[11px]">{v.purposeDescription}</span>}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-[13px] tabular-nums text-foreground-secondary">
                        {fmtDateTime(v.plannedStart)}
                        <span className="block text-[11px]">to {fmtDateTime(v.plannedEnd)}</span>
                      </td>
                      <td className="px-5 py-3 text-[13px] text-foreground-secondary">{v.escortRequired ? "Required" : "—"}</td>
                      <td className="px-5 py-3 text-right">
                        <Badge tone={meta.tone} variant="soft">
                          {meta.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-border px-5 py-3 text-xs text-foreground-muted">
          Showing {filtered.length} of {visits.length} visits
        </div>
      </Card>
    </DashboardLayout>
  );
}
