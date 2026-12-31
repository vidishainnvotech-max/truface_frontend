"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { mobileAdmin, rowId, type Row } from "@/lib/api/admin";
import { mobileVisitsConfig } from "@/config/admin-modules";

import { MobilePolicyForm } from "@/components/features/admin/MobilePolicyForm";

function ReviewsPanel() {
  const toast = useToast();
  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? user?.tenantId ?? null;
  const query = tenantId ? { tenant_id: tenantId } : undefined;
  const [rows, setRows] = React.useState<Row[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<Row | null>(null);
  const [decision, setDecision] = React.useState("approve");
  const [reasonCode, setReasonCode] = React.useState("");
  const [comment, setComment] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    mobileAdmin.reviews
      .list({ ...(query ?? {}), per_page: 15, page: 1 })
      .then(({ rows: list }) => {
        if (!cancelled) setRows(list);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err instanceof Error ? err.message : "Failed to load reviews.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const decide = async () => {
    if (!selected) return;
    const caseId = rowId(selected);
    setBusy(true);
    try {
      await mobileAdmin.reviews.decide(caseId, {
        decision,
        ...(reasonCode.trim() ? { reason_code: reasonCode.trim() } : {}),
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      }, query);
      toast.success("Review decision recorded.");
      setSelected(null);
      setTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Decision failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-primary">Mobile Attendance Reviews</h2>
          <p className="text-sm text-foreground-muted">Approve or reject flagged punches (PDF #288â€“290).</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setTick((t) => t + 1)}>
          Refresh
        </Button>
      </div>
      {loading ? (
        <p className="text-sm text-foreground-muted">Loadingâ€¦</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-foreground-muted">No review cases.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {rows.map((row, i) => (
            <li key={rowId(row) || String(i)} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <span className="font-mono text-xs">{rowId(row)}</span>
              <span className="text-foreground-muted">{String(row.status ?? row.decision ?? "")}</span>
              <Button variant="ghost" size="sm" onClick={() => setSelected(row)}>
                Review
              </Button>
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <div className="grid grid-cols-1 gap-4 rounded-md bg-surface-muted p-4 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="font-medium">Decide case <span className="font-mono text-xs">{rowId(selected)}</span></p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-sm font-medium">Decision</span>
                <Select
                  options={[
                    { value: "approve", label: "Approve" },
                    { value: "reject", label: "Reject" },
                  ]}
                  value={decision}
                  onChange={setDecision}
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-sm font-medium">Reason Code</span>
                <Input value={reasonCode} onChange={(e) => setReasonCode(e.target.value)} />
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Comment</span>
              <Input value={comment} onChange={(e) => setComment(e.target.value)} />
            </label>
            <div className="flex gap-2">
              <Button onClick={() => void decide()} loading={busy}>
                Record decision
              </Button>
              <Button variant="ghost" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Selfie</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mobileAdmin.reviews.selfieUrl(rowId(selected), query)}
              alt="Review case selfie"
              className="max-h-64 rounded-md border border-border object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}

export default function MobileVisitsPage() {
  const [tab, setTab] = React.useState("visits");
  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Mobile Attendance &amp; Field Visits</h1>
          <p className="truncate text-xs text-foreground-muted">Field visits, review cases and mobile policy</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <Tabs
        items={[
          { value: "visits", label: "Field Visits" },
          { value: "reviews", label: "Reviews" },
          { value: "policy", label: "Policy" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "visits" && <AdminEntityWorkspace config={mobileVisitsConfig} embedded />}
      {tab === "reviews" && <ReviewsPanel />}
      {tab === "policy" && <MobilePolicyForm />}
    </DashboardLayout>
  );
}
