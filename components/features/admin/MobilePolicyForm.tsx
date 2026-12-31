"use client";

import * as React from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { mobileAdmin } from "@/lib/api/admin";

/** Mobile attendance policy form (PDF #286–287) — shared by /mobile-visits and /settings. */
export function MobilePolicyForm() {
  const toast = useToast();
  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? user?.tenantId ?? null;
  const query = tenantId ? { tenant_id: tenantId } : undefined;
  const [maxAccuracy, setMaxAccuracy] = React.useState("50");
  const [maxAge, setMaxAge] = React.useState("300");
  const [selfieRequired, setSelfieRequired] = React.useState(true);
  const [riskAction, setRiskAction] = React.useState("review");
  const [visitApprovalMode, setVisitApprovalMode] = React.useState("manager_review");
  const [faceMatchRequired, setFaceMatchRequired] = React.useState(true);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    mobileAdmin.policy
      .get(query)
      .then((policy) => {
        if (cancelled) return;
        if (typeof policy.max_accuracy_meters === "number") setMaxAccuracy(String(policy.max_accuracy_meters));
        if (typeof policy.max_location_age_seconds === "number") setMaxAge(String(policy.max_location_age_seconds));
        if (typeof policy.selfie_required === "boolean") setSelfieRequired(policy.selfie_required);
        if (typeof policy.risk_action === "string") setRiskAction(policy.risk_action);
        if (typeof policy.visit_approval_mode === "string") setVisitApprovalMode(policy.visit_approval_mode);
        if (typeof policy.face_match_required === "boolean") setFaceMatchRequired(policy.face_match_required);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      await mobileAdmin.policy.update(
        {
          max_accuracy_meters: Number(maxAccuracy || 50),
          max_location_age_seconds: Number(maxAge || 300),
          selfie_required: selfieRequired,
          risk_action: riskAction,
          visit_approval_mode: visitApprovalMode,
          face_match_required: faceMatchRequired,
        },
        query
      );
      toast.success("Mobile attendance policy saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Mobile Attendance Policy</h2>
        <p className="text-sm text-foreground-muted">GPS accuracy, selfie and risk rules for mobile punches (PDF #286–287).</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Max Accuracy (meters)</span>
          <Input type="number" value={maxAccuracy} onChange={(e) => setMaxAccuracy(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Max Location Age (seconds)</span>
          <Input type="number" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Risk Action</span>
          <Select
            options={[
              { value: "review", label: "Review" },
              { value: "block", label: "Block" },
              { value: "allow", label: "Allow" },
            ]}
            value={riskAction}
            onChange={setRiskAction}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Visit Approval Mode</span>
          <Select
            options={[
              { value: "manager_review", label: "Manager Review" },
              { value: "auto", label: "Auto" },
            ]}
            value={visitApprovalMode}
            onChange={setVisitApprovalMode}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-6">
        <Switch checked={selfieRequired} onChange={setSelfieRequired} label="Selfie required" />
        <Switch checked={faceMatchRequired} onChange={setFaceMatchRequired} label="Face match required" />
      </div>
      <Button onClick={() => void save()} loading={busy}>
        Save policy
      </Button>
    </section>
  );
}
