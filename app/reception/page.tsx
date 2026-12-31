"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { receptionAdmin, temporaryCredentialsAdmin, visitsAdminExtra, type Row } from "@/lib/api/admin";

/**
 * Reception desk (PDF #355–356, #88–89): check visitors in/out by visit
 * public id, record screening checks and revoke temporary credentials.
 * Super admins must scope every call with `tenant_id`.
 */
export default function ReceptionPage() {
  const toast = useToast();
  const [visitId, setVisitId] = React.useState("");
  const [tenantId, setTenantId] = React.useState("");
  const [accessGroupId, setAccessGroupId] = React.useState("");
  const [credentialType, setCredentialType] = React.useState("");
  const [checkinDeviceId, setCheckinDeviceId] = React.useState("");
  const [badgePrinted, setBadgePrinted] = React.useState(false);
  const [orientationCompleted, setOrientationCompleted] = React.useState(false);
  const [badgeReturned, setBadgeReturned] = React.useState(true);
  const [reason, setReason] = React.useState("");
  const [checkType, setCheckType] = React.useState("");
  const [resultCode, setResultCode] = React.useState("clear");
  const [providerCode, setProviderCode] = React.useState("");
  const [riskLevel, setRiskLevel] = React.useState("");
  const [evidenceReference, setEvidenceReference] = React.useState("");
  const [consentPublicId, setConsentPublicId] = React.useState("");
  const [credentialId, setCredentialId] = React.useState("");
  const [result, setResult] = React.useState<unknown>(null);
  const [busy, setBusy] = React.useState(false);

  const tenantQuery = tenantId.trim() ? { tenant_id: Number(tenantId) } : undefined;

  const run = async (action: () => Promise<unknown>, success: string) => {
    if (!visitId.trim()) {
      toast.error("Enter a visit public ID first.");
      return;
    }
    setBusy(true);
    try {
      const data = await action();
      setResult(data);
      toast.success(success);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  const checkIn = () =>
    run(
      () =>
        receptionAdmin.checkIn(
          visitId.trim(),
          {
            ...(accessGroupId.trim() ? { access_group_id: Number(accessGroupId) } : {}),
            ...(credentialType.trim() ? { credential_type: credentialType.trim() } : {}),
            ...(checkinDeviceId.trim() ? { checkin_device_id: Number(checkinDeviceId) } : {}),
            badge_printed: badgePrinted,
            orientation_completed: orientationCompleted,
          } as Row,
          tenantQuery
        ),
      "Visitor checked in and temporary credential issued."
    );

  const checkOut = () =>
    run(
      () =>
        receptionAdmin.checkOut(
          visitId.trim(),
          {
            badge_returned: badgeReturned,
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          } as Row,
          tenantQuery
        ),
      "Visitor checked out; credential revoked."
    );

  const screening = () =>
    run(
      () =>
        visitsAdminExtra.screeningCheck(
          visitId.trim(),
          {
            check_type: checkType.trim(),
            result_code: resultCode,
            ...(providerCode.trim() ? { provider_code: providerCode.trim() } : {}),
            ...(consentPublicId.trim() ? { consent_public_id: consentPublicId.trim() } : {}),
            ...(riskLevel.trim() ? { risk_level: riskLevel.trim() } : {}),
            ...(evidenceReference.trim() ? { evidence_reference: evidenceReference.trim() } : {}),
          } as Row,
          tenantQuery
        ),
      "Visitor screening result recorded."
    );

  const revokeCredential = async () => {
    if (!credentialId.trim()) {
      toast.error("Enter a temporary credential public ID.");
      return;
    }
    setBusy(true);
    try {
      const data = await temporaryCredentialsAdmin.revoke(credentialId.trim(), reason.trim() || "Reception revocation", tenantQuery);
      setResult(data);
      toast.success("Temporary credential revoked.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Revoke failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Reception</h1>
          <p className="truncate text-xs text-foreground-muted">Visitor check-in/out, screening and credential revocation</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <section className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Visit Public ID *</span>
          <Input value={visitId} onChange={(e) => setVisitId(e.target.value)} placeholder="01J…" className="font-mono text-xs" />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Tenant ID (super admins)</span>
          <Input type="number" value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
        </label>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="font-semibold text-primary">Check in</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Access Group ID</span>
              <Input type="number" value={accessGroupId} onChange={(e) => setAccessGroupId(e.target.value)} />
            </label>
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Check-in Device ID</span>
              <Input type="number" value={checkinDeviceId} onChange={(e) => setCheckinDeviceId(e.target.value)} />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium">Credential Type</span>
              <Input value={credentialType} onChange={(e) => setCredentialType(e.target.value)} placeholder="temporary_badge" />
            </label>
          </div>
          <div className="flex flex-wrap gap-6">
            <Switch checked={badgePrinted} onChange={setBadgePrinted} label="Badge printed" />
            <Switch checked={orientationCompleted} onChange={setOrientationCompleted} label="Orientation completed" />
          </div>
          <Button onClick={() => void checkIn()} loading={busy}>
            Check in visitor
          </Button>
        </section>

        <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
          <h2 className="font-semibold text-primary">Check out</h2>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Reason</span>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Visit completed" />
          </label>
          <Switch checked={badgeReturned} onChange={setBadgeReturned} label="Badge returned" />
          <Button variant="outline" onClick={() => void checkOut()} loading={busy}>
            Check out visitor
          </Button>
          <div className="space-y-2 border-t border-border pt-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Temporary Credential Public ID</span>
              <Input value={credentialId} onChange={(e) => setCredentialId(e.target.value)} className="font-mono text-xs" />
            </label>
            <Button variant="outline" onClick={() => void revokeCredential()} loading={busy}>
              Revoke credential
            </Button>
          </div>
        </section>
      </div>

      <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
        <h2 className="font-semibold text-primary">Record screening check</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Check Type *</span>
            <Input value={checkType} onChange={(e) => setCheckType(e.target.value)} placeholder="identity" />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Result</span>
            <Select
              options={[
                { value: "clear", label: "Clear" },
                { value: "flag", label: "Flag" },
                { value: "deny", label: "Deny" },
              ]}
              value={resultCode}
              onChange={setResultCode}
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Provider Code</span>
            <Input value={providerCode} onChange={(e) => setProviderCode(e.target.value)} />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Consent Public ID</span>
            <Input value={consentPublicId} onChange={(e) => setConsentPublicId(e.target.value)} className="font-mono text-xs" />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Risk Level</span>
            <Input value={riskLevel} onChange={(e) => setRiskLevel(e.target.value)} placeholder="low" />
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Evidence Reference</span>
            <Input value={evidenceReference} onChange={(e) => setEvidenceReference(e.target.value)} />
          </label>
        </div>
        <Button variant="outline" onClick={() => void screening()} loading={busy}>
          Record screening
        </Button>
      </section>

      {result !== null && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h2 className="mb-2 font-semibold text-primary">Result</h2>
          <pre className="max-h-80 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{JSON.stringify(result, null, 2)}</pre>
        </section>
      )}
    </DashboardLayout>
  );
}
