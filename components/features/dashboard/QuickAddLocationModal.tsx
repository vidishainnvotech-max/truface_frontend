"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { FormField } from "@/components/common/Form";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { createLocation } from "@/lib/api/locations";
import { locationKindOptions } from "@/config/organization";
import type { OrgRow } from "@/types/organization";

export interface QuickAddLocationModalProps {
  open: boolean;
  onClose: () => void;
}

/** Dashboard quick-add backed by POST /locations (PDF #279). */
export function QuickAddLocationModal({ open, onClose }: QuickAddLocationModalProps) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [kind, setKind] = React.useState("office");
  const [countryCode, setCountryCode] = React.useState("IN");
  const [timezone, setTimezone] = React.useState("Asia/Kolkata");
  const [busy, setBusy] = React.useState(false);

  const submit = async () => {
    if (!code.trim() || !name.trim()) {
      toast.error("Code and name are required.");
      return;
    }
    setBusy(true);
    try {
      const row: OrgRow = {
        id: "",
        code: code.trim(),
        name: name.trim(),
        location_kind: kind,
        country_code: countryCode.trim() || "IN",
        timezone: timezone.trim() || "Asia/Kolkata",
        status: "active",
      } as OrgRow;
      const tenantNumericId = user?.tenant_id ?? user?.tenantId ?? null;
      await createLocation("", row, tenantNumericId);
      toast.success("Location created successfully.");
      onClose();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create location.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-cta" aria-hidden />
          Quick Add Location
        </span>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} loading={busy}>
            Create location
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Code" htmlFor="quick-loc-code" required>
          <Input id="quick-loc-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="LOC-001" disabled={busy} />
        </FormField>
        <FormField label="Name" htmlFor="quick-loc-name" required>
          <Input id="quick-loc-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pune Plant Campus" disabled={busy} />
        </FormField>
        <FormField label="Location Kind" htmlFor="quick-loc-kind">
          <Select id="quick-loc-kind" value={kind} options={locationKindOptions} onChange={setKind} disabled={busy} />
        </FormField>
        <FormField label="Timezone" htmlFor="quick-loc-tz">
          <Input id="quick-loc-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} disabled={busy} />
        </FormField>
        <FormField label="Country Code" htmlFor="quick-loc-country">
          <Input id="quick-loc-country" value={countryCode} onChange={(e) => setCountryCode(e.target.value)} disabled={busy} />
        </FormField>
      </div>
    </Modal>
  );
}
