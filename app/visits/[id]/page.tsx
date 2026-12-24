"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, BadgeCheck, LogIn, LogOut, Send, ShieldCheck } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/common";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { FormField } from "@/components/common/Form";
import { SettingRow } from "@/components/common/SettingRow";
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/components/ui/Toast";
import {
  getVisit,
  submitVisit,
  recordVisitApproval,
  recordVisitScreening,
  checkInVisit,
  checkOutVisit,
} from "@/lib/api/visits";
import { listEmployees } from "@/lib/api/employees";
import { listLocations } from "@/lib/api/locations";
import { ApiError } from "@/lib/api/errors";
import { useAuth } from "@/context/auth-context";
import type {
  ScreeningFormValues,
  Visit,
  VisitCheckInFormValues,
  VisitCheckInResult,
  VisitCheckOutFormValues,
  VisitCheckOutResult,
} from "@/types/visits";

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
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("en-IN");
}

type Busy = "submit" | "approve" | "reject" | "screening" | "checkin" | "checkout" | null;

export default function VisitDetailPage() {
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const { user } = useAuth();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const [visit, setVisit] = React.useState<Visit | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notFound, setNotFound] = React.useState(false);
  const [busy, setBusy] = React.useState<Busy>(null);
  const [comment, setComment] = React.useState("");
  const [credential, setCredential] = React.useState<VisitCheckInResult | null>(null);
  const [checkoutResult, setCheckoutResult] = React.useState<VisitCheckOutResult | null>(null);
  const [screening, setScreening] = React.useState<ScreeningFormValues>({
    checkType: "security",
    providerCode: "internal",
    resultCode: "clear",
    riskLevel: "low",
    evidenceReference: "",
  });
  const [checkIn, setCheckIn] = React.useState<VisitCheckInFormValues>({
    credentialType: "qr",
    badgePrinted: true,
    orientationCompleted: true,
    accessGroupId: "",
  });
  const [checkOut, setCheckOut] = React.useState<VisitCheckOutFormValues>({
    checkoutReason: "visit_completed",
    notes: "",
  });

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [v, employeesResult, locationsResult] = await Promise.all([
        getVisit(params.id, tenantNumericId),
        listEmployees().catch(() => null),
        listLocations("", tenantNumericId).catch(() => null),
      ]);
      let hostName = v.hostEmployeeName;
      if (!hostName && employeesResult) {
        hostName = employeesResult.employees.find((e) => e.id === v.hostEmployeePublicId)?.fullName;
      }
      let locationName = v.locationName;
      if (!locationName && locationsResult) {
        const loc = locationsResult.find((l) => String(l.public_id ?? l.id ?? "") === v.locationPublicId);
        locationName = loc ? String(loc.name ?? loc.code ?? "") : undefined;
      }
      setVisit({ ...v, hostEmployeeName: hostName, locationName });
      setNotFound(false);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load visit.");
      }
    } finally {
      setLoading(false);
    }
  }, [params.id, tenantNumericId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const run = async (kind: Exclude<Busy, null>, fn: () => Promise<void>, successMsg: string) => {
    setBusy(kind);
    try {
      await fn();
      toast.success(successMsg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-secondary" />
      </div>
    );
  }

  if (notFound || !visit) {
    return (
      <DashboardLayout
        guarded={false}
        breadcrumbs={[{ label: "Visitor Management", href: "/visits" }, { label: "Visit Details" }]}
        header={<PageHeader title="Visit Details" description="Record not found" />}
        width="full"
        className="space-y-5 pb-4"
      >
        <EmptyState
          title="Visit not found"
          description={error ?? `No visit exists with ID "${params.id}". It may have been removed.`}
          action={
            error ? (
              <Button variant="secondary" onClick={() => void load()}>
                Retry
              </Button>
            ) : (
              <Button leftIcon={<ArrowLeft className="h-4 w-4" />} href="/visits">
                Back to Visitor Management
              </Button>
            )
          }
        />
      </DashboardLayout>
    );
  }

  const statusMeta = STATUS_META[visit.visitStatus] ?? { label: visit.visitStatus, tone: "neutral" as const };
  const isDraft = visit.visitStatus === "draft";
  const isPending = visit.visitStatus === "pending_approval";
  const isApproved = visit.visitStatus === "approved";
  const isCheckedOut = visit.visitStatus === "checked_out" || checkoutResult !== null;
  const canCheckOut = !isCheckedOut && (credential !== null || visit.visitStatus === "checked_in");

  return (
    <DashboardLayout
      guarded={false}
      breadcrumbs={[
        { label: "Visitor Management", href: "/visits" },
        { label: visit.visitorFullName || "Visit" },
      ]}
      header={
        <PageHeader
          title={visit.visitorFullName || "Visit Details"}
          description={`${visit.visitType} · ${visit.purposeCode}`}
          actions={<Badge tone={statusMeta.tone} variant="soft">{statusMeta.label}</Badge>}
        />
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <h3 className="mb-4 text-base font-semibold text-primary">Visitor</h3>
            <div className="space-y-2.5 text-sm">
              <Row label="Full Name" value={visit.visitorFullName} />
              <Row label="Mobile" value={visit.visitorMobile} />
              <Row label="Email" value={visit.visitorEmail} />
              <Row label="Host Employee" value={visit.hostEmployeeName || visit.hostEmployeePublicId} />
              <Row label="Location" value={visit.locationName || visit.locationPublicId} />
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 text-base font-semibold text-primary">Visit Details</h3>
            <div className="space-y-2.5 text-sm">
              <Row label="Visit Type" value={visit.visitType} />
              <Row label="Purpose" value={[visit.purposeCode, visit.purposeDescription].filter(Boolean).join(" — ")} />
              <Row label="Planned Start" value={fmtDateTime(visit.plannedStart)} />
              <Row label="Planned End" value={fmtDateTime(visit.plannedEnd)} />
              <Row label="Escort Required" value={visit.escortRequired ? "Yes" : "No"} />
              <Row label="Guests" value={String(visit.guestsCount)} />
              <Row label="Visit ID" value={visit.id} mono />
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 text-base font-semibold text-primary">Approval Steps</h3>
            {visit.approvalSteps.length === 0 ? (
              <p className="text-sm text-foreground-muted">No approval steps yet — submit the visit to start approval.</p>
            ) : (
              <ol className="space-y-3">
                {visit.approvalSteps.map((s) => (
                  <li key={s.id} className="rounded-lg bg-surface-muted px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        Step {s.stepNo} · {s.approverType}
                        {s.approverUserId !== null ? ` #${s.approverUserId}` : ""}
                      </span>
                      <Badge tone={s.stepStatus === "approved" ? "success" : s.stepStatus === "rejected" ? "danger" : "warning"} variant="soft">
                        {s.stepStatus}
                      </Badge>
                    </div>
                    {s.comment && <p className="mt-1 text-foreground-secondary">“{s.comment}”</p>}
                    {s.actedAt && <p className="mt-0.5 text-xs text-foreground-muted">Acted {fmtDateTime(s.actedAt)}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {isDraft && (
            <Card>
              <h3 className="mb-2 text-base font-semibold text-primary">Submit for Approval</h3>
              <p className="mb-4 text-sm text-foreground-muted">This draft is not visible to approvers yet. Submit it to start the approval flow.</p>
              <Button
                leftIcon={<Send className="h-3.5 w-3.5" />}
                loading={busy === "submit"}
                onClick={() =>
                  void run("submit", async () => {
                    setVisit(await submitVisit(visit.id));
                  }, "Visit submitted for approval")
                }
              >
                Submit for Approval
              </Button>
            </Card>
          )}

          {isPending && (
            <Card>
              <h3 className="mb-4 text-base font-semibold text-primary">Approval Decision</h3>
              <FormField label="Comment (optional)" htmlFor="approval-comment">
                <Input
                  id="approval-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="e.g. Approved for business meeting."
                />
              </FormField>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  leftIcon={<BadgeCheck className="h-3.5 w-3.5" />}
                  loading={busy === "approve"}
                  onClick={() =>
                    void run("approve", async () => {
                      setVisit(await recordVisitApproval(visit.id, "approve", comment));
                    }, "Visit approved")
                  }
                >
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  loading={busy === "reject"}
                  onClick={() =>
                    void run("reject", async () => {
                      setVisit(await recordVisitApproval(visit.id, "reject", comment));
                    }, "Visit rejected")
                  }
                >
                  Reject
                </Button>
              </div>
            </Card>
          )}

          {isApproved && !credential && (
            <>
              <Card>
                <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-primary">
                  <ShieldCheck className="h-4 w-4 text-cta" /> Visitor Screening
                </h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                  <FormField label="Check Type" htmlFor="screening-type">
                    <Select
                      id="screening-type"
                      value={screening.checkType}
                      options={[
                        { label: "Security", value: "security" },
                        { label: "Identity", value: "identity" },
                        { label: "Background", value: "background" },
                      ]}
                      onChange={(v) => setScreening((s) => ({ ...s, checkType: v }))}
                    />
                  </FormField>
                  <FormField label="Provider Code" htmlFor="screening-provider">
                    <Select
                      id="screening-provider"
                      value={screening.providerCode}
                      options={[
                        { label: "Internal", value: "internal" },
                        { label: "Third Party", value: "third_party" },
                      ]}
                      onChange={(v) => setScreening((s) => ({ ...s, providerCode: v }))}
                    />
                  </FormField>
                  <FormField label="Result" htmlFor="screening-result">
                    <Select
                      id="screening-result"
                      value={screening.resultCode}
                      options={[
                        { label: "Clear", value: "clear" },
                        { label: "Flagged", value: "flagged" },
                        { label: "Rejected", value: "rejected" },
                      ]}
                      onChange={(v) => setScreening((s) => ({ ...s, resultCode: v }))}
                    />
                  </FormField>
                  <FormField label="Risk Level" htmlFor="screening-risk">
                    <Select
                      id="screening-risk"
                      value={screening.riskLevel}
                      options={[
                        { label: "Low", value: "low" },
                        { label: "Medium", value: "medium" },
                        { label: "High", value: "high" },
                      ]}
                      onChange={(v) => setScreening((s) => ({ ...s, riskLevel: v }))}
                    />
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField label="Evidence Reference" htmlFor="screening-evidence">
                      <Input
                        id="screening-evidence"
                        value={screening.evidenceReference}
                        onChange={(e) => setScreening((s) => ({ ...s, evidenceReference: e.target.value }))}
                        placeholder="e.g. SECURITY-CHECK-001"
                        className="font-mono"
                      />
                    </FormField>
                  </div>
                </div>
                <div className="mt-4">
                  <Button
                    variant="secondary"
                    loading={busy === "screening"}
                    onClick={() =>
                      void run("screening", async () => {
                        await recordVisitScreening(visit.id, screening);
                      }, "Screening result recorded")
                    }
                  >
                    Record Screening
                  </Button>
                </div>
              </Card>

              <Card>
                <h3 className="mb-4 text-base font-semibold text-primary">Check In Visitor</h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                  <FormField label="Credential Type" htmlFor="credential-type">
                    <Select
                      id="credential-type"
                      value={checkIn.credentialType}
                      options={[
                        { label: "QR", value: "qr" },
                        { label: "Card", value: "card" },
                        { label: "RFID", value: "rfid" },
                      ]}
                      onChange={(v) => setCheckIn((c) => ({ ...c, credentialType: v }))}
                    />
                  </FormField>
                  <FormField label="Access Group ID" htmlFor="access-group">
                    <Input
                      id="access-group"
                      inputMode="numeric"
                      value={checkIn.accessGroupId}
                      onChange={(e) => setCheckIn((c) => ({ ...c, accessGroupId: e.target.value }))}
                      placeholder="e.g. 1"
                    />
                  </FormField>
                </div>
                <div className="mt-2 divide-y divide-border border-t border-border pt-2">
                  <SettingRow title="Badge Printed" description="Visitor badge has been printed and handed over.">
                    <Switch
                      checked={checkIn.badgePrinted}
                      onChange={(v) => setCheckIn((c) => ({ ...c, badgePrinted: v }))}
                    />
                  </SettingRow>
                  <SettingRow title="Orientation Completed" description="Safety / site orientation briefing completed.">
                    <Switch
                      checked={checkIn.orientationCompleted}
                      onChange={(v) => setCheckIn((c) => ({ ...c, orientationCompleted: v }))}
                    />
                  </SettingRow>
                </div>
                <div className="mt-4">
                  <Button
                    leftIcon={<LogIn className="h-3.5 w-3.5" />}
                    loading={busy === "checkin"}
                    onClick={() =>
                      void run("checkin", async () => {
                        const result = await checkInVisit(visit.id, checkIn);
                        setCredential(result);
                        void load();
                      }, "Visitor checked in — credential issued")
                    }
                  >
                    Check In &amp; Issue Credential
                  </Button>
                </div>
              </Card>
            </>
          )}

          {credential && (
            <Card>
              <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-primary">
                <BadgeCheck className="h-4 w-4 text-success" /> Credential Issued
              </h3>
              <div className="space-y-2.5 text-sm">
                <Row label="Credential ID" value={credential.credentialPublicId} mono />
                <Row label="Access Grant" value={credential.accessGrantStatus} />
              </div>
              {credential.credentialSecret && (
                <div className="mt-4 rounded-lg bg-warning-bg px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-warning">Credential Secret (shown once)</p>
                  <p className="mt-1 break-all font-mono text-sm font-semibold text-foreground">{credential.credentialSecret}</p>
                </div>
              )}
            </Card>
          )}

          {canCheckOut && (
            <Card>
              <h3 className="mb-4 text-base font-semibold text-primary">Check Out Visitor</h3>
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                <FormField label="Checkout Reason" htmlFor="checkout-reason">
                  <Select
                    id="checkout-reason"
                    value={checkOut.checkoutReason}
                    options={[
                      { label: "Visit Completed", value: "visit_completed" },
                      { label: "Left Early", value: "left_early" },
                      { label: "Cancelled", value: "cancelled" },
                    ]}
                    onChange={(v) => setCheckOut((c) => ({ ...c, checkoutReason: v }))}
                  />
                </FormField>
                <FormField label="Notes" htmlFor="checkout-notes">
                  <Input
                    id="checkout-notes"
                    value={checkOut.notes}
                    onChange={(e) => setCheckOut((c) => ({ ...c, notes: e.target.value }))}
                    placeholder="e.g. Visitor meeting completed successfully."
                  />
                </FormField>
              </div>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  loading={busy === "checkout"}
                  onClick={() =>
                    void run("checkout", async () => {
                      const result = await checkOutVisit(visit.id, checkOut);
                      setCheckoutResult(result);
                      setCredential(null);
                      void load();
                    }, "Visitor checked out — credential revoked")
                  }
                >
                  Check Out
                </Button>
              </div>
            </Card>
          )}

          {visit.visitStatus === "rejected" && (
            <Card>
              <p className="text-sm text-danger">This visit was rejected and cannot proceed to screening or check-in.</p>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-foreground-muted">{label}</span>
      <span className={`text-right font-medium text-foreground ${mono ? "break-all font-mono text-xs" : ""}`}>
        {value || "—"}
      </span>
    </div>
  );
}
