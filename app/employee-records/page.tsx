"use client";

import * as React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AdminEntityWorkspace } from "@/components/features/admin/AdminEntityWorkspace";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { listEmployees } from "@/lib/api/employees";
import { employeeSubAdmin, type Row } from "@/lib/api/admin";
import {
  employeeAddressesConfig,
  employeeAssignmentsConfig,
  employeeContactsConfig,
  employeeDocumentsConfig,
  employeeEmergencyContactsConfig,
} from "@/config/admin-modules";

const PROFILE_FIELDS: { key: string; label: string; type?: string }[] = [
  { key: "legal_first_name", label: "Legal First Name" },
  { key: "legal_middle_name", label: "Legal Middle Name" },
  { key: "legal_last_name", label: "Legal Last Name" },
  { key: "preferred_name", label: "Preferred Name" },
  { key: "former_name", label: "Former Name" },
  { key: "date_of_birth", label: "Date of Birth", type: "date" },
  { key: "gender_code", label: "Gender Code" },
  { key: "marital_status_code", label: "Marital Status Code" },
  { key: "blood_group_code", label: "Blood Group Code" },
  { key: "nationality_country_code", label: "Nationality Country", },
  { key: "birth_country_code", label: "Birth Country" },
  { key: "birth_place", label: "Birth Place" },
  { key: "preferred_language", label: "Preferred Language" },
  { key: "aadhaar_vault_reference", label: "Aadhaar Vault Reference" },
  { key: "aadhaar_last4", label: "Aadhaar (last 4)" },
  { key: "tax_identifier", label: "Tax Identifier" },
];

function ProfileSection({ employeeId }: { employeeId: string }) {
  const toast = useToast();
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [recordVersion, setRecordVersion] = React.useState<number | null>(null);
  const [exists, setExists] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    employeeSubAdmin.profile
      .get(employeeId)
      .then((profile) => {
        if (cancelled) return;
        const next: Record<string, string> = {};
        for (const field of PROFILE_FIELDS) {
          const v = profile[field.key];
          next[field.key] = typeof v === "string" ? v : "";
        }
        setValues(next);
        if (typeof profile.record_version === "number") setRecordVersion(profile.record_version);
        setExists(true);
      })
      .catch(() => {
        if (!cancelled) setExists(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  const save = async () => {
    setBusy(true);
    try {
      const body: Row = {};
      for (const field of PROFILE_FIELDS) {
        const v = values[field.key]?.trim();
        if (v) body[field.key] = v;
      }
      if (exists) {
        await employeeSubAdmin.profile.patch(employeeId, { ...body, record_version: recordVersion ?? 1 });
        toast.success("Employee profile updated.");
      } else {
        await employeeSubAdmin.profile.create(employeeId, body);
        toast.success("Employee profile created.");
        setExists(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Profile save failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="text-sm text-foreground-muted">Loading profile…</p>;

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Employee Profile</h2>
        <p className="text-sm text-foreground-muted">
          {exists ? "Legal name and personal details (PDF #236–238)." : "No profile yet — create one (PDF #236–238)."}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PROFILE_FIELDS.map((field) => (
          <label key={field.key} className="space-y-1.5">
            <span className="text-sm font-medium">{field.label}</span>
            <Input
              type={field.type ?? "text"}
              value={values[field.key] ?? ""}
              onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
            />
          </label>
        ))}
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Privacy Metadata (JSON)</span>
          <Input placeholder="{}" disabled />
        </label>
      </div>
      <Button onClick={() => void save()} loading={busy}>
        {exists ? "Save profile" : "Create profile"}
      </Button>
    </section>
  );
}

function FaceSection({ employeeId }: { employeeId: string }) {
  const toast = useToast();
  const [file, setFile] = React.useState<File | undefined>(undefined);
  const [busy, setBusy] = React.useState(false);
  const [refreshKey, setRefreshKey] = React.useState(0);

  const upload = async () => {
    if (!file) {
      toast.error("Choose a face photo first.");
      return;
    }
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("face_photo", file);
      await employeeSubAdmin.faceReference.upload(employeeId, formData);
      toast.success("Employee face reference saved.");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div>
        <h2 className="font-semibold text-primary">Face Reference</h2>
        <p className="text-sm text-foreground-muted">Stored enrollment photo (PDF #233–234).</p>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={refreshKey}
          src={`${employeeSubAdmin.faceReference.url(employeeId)}?t=${refreshKey}`}
          alt="Employee face reference"
          className="h-40 w-40 rounded-lg border border-border bg-surface-muted object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.opacity = "0.35";
          }}
        />
        <div className="space-y-2">
          <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0])} />
          <Button onClick={() => void upload()} loading={busy}>
            Upload face photo
          </Button>
        </div>
      </div>
    </section>
  );
}

function TrackingSection({ employeeId }: { employeeId: string }) {
  const toast = useToast();
  const [current, setCurrent] = React.useState<unknown>(null);
  const [history, setHistory] = React.useState<unknown>(null);
  const [busy, setBusy] = React.useState(false);

  const load = async () => {
    setBusy(true);
    try {
      const [cur, hist] = await Promise.all([
        employeeSubAdmin.tracking.currentLocation(employeeId).catch(() => null),
        employeeSubAdmin.tracking.locationHistory(employeeId, { per_page: 15, page: 1 }).catch(() => null),
      ]);
      setCurrent(cur);
      setHistory(hist);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Tracking load failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-primary">Location Tracking</h2>
          <p className="text-sm text-foreground-muted">Current location and history (PDF #219, #235).</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} loading={busy}>
          Load tracking
        </Button>
      </div>
      {current !== null && (
        <div>
          <p className="mb-1 text-sm font-medium">Current location</p>
          <pre className="max-h-48 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{JSON.stringify(current, null, 2)}</pre>
        </div>
      )}
      {history !== null && (
        <div>
          <p className="mb-1 text-sm font-medium">Location history</p>
          <pre className="max-h-48 overflow-auto rounded-md bg-surface-muted p-3 text-xs">{JSON.stringify(history, null, 2)}</pre>
        </div>
      )}
      {current === null && history === null && <p className="text-sm text-foreground-muted">Press “Load tracking” to fetch.</p>}
    </section>
  );
}

export default function EmployeeRecordsPage() {
  const [tab, setTab] = React.useState("profile");
  const [employees, setEmployees] = React.useState<{ value: string; label: string }[]>([]);
  const [employeeId, setEmployeeId] = React.useState<string>("");
  const [manualId, setManualId] = React.useState("");

  React.useEffect(() => {
    listEmployees()
      .then(({ employees: rows }) =>
        setEmployees(rows.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode || e.id})` })))
      )
      .catch(() => setEmployees([]));
  }, []);

  const selectedId = manualId.trim() || employeeId;

  return (
    <DashboardLayout
      header={
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight text-foreground">Employee Records</h1>
          <p className="truncate text-xs text-foreground-muted">Profile, addresses, contacts, documents, face and tracking per employee</p>
        </div>
      }
      width="full"
      className="space-y-5 pb-4"
    >
      <section className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Employee</span>
          <Select
            options={employees}
            value={employeeId}
            onChange={(v) => {
              setEmployeeId(v);
              setManualId("");
            }}
            placeholder="Select employee"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">…or Employee Public ID</span>
          <Input value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder="01J…" className="font-mono text-xs" />
        </label>
      </section>

      {selectedId ? (
        <>
          <Tabs
            items={[
              { value: "profile", label: "Profile" },
              { value: "addresses", label: "Addresses" },
              { value: "contacts", label: "Contacts" },
              { value: "documents", label: "Documents" },
              { value: "emergency", label: "Emergency Contacts" },
              { value: "face", label: "Face Reference" },
              { value: "assignments", label: "Assignments" },
              { value: "tracking", label: "Tracking" },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === "profile" && <ProfileSection key={selectedId} employeeId={selectedId} />}
          {tab === "addresses" && <AdminEntityWorkspace key={selectedId} config={employeeAddressesConfig(selectedId)} embedded />}
          {tab === "contacts" && <AdminEntityWorkspace key={selectedId} config={employeeContactsConfig(selectedId)} embedded />}
          {tab === "documents" && <AdminEntityWorkspace key={selectedId} config={employeeDocumentsConfig(selectedId)} embedded />}
          {tab === "emergency" && <AdminEntityWorkspace key={selectedId} config={employeeEmergencyContactsConfig(selectedId)} embedded />}
          {tab === "face" && <FaceSection key={selectedId} employeeId={selectedId} />}
          {tab === "assignments" && <AdminEntityWorkspace config={employeeAssignmentsConfig} embedded />}
          {tab === "tracking" && <TrackingSection key={selectedId} employeeId={selectedId} />}
        </>
      ) : (
        <p className="rounded-lg border border-border bg-surface px-4 py-8 text-center text-sm text-foreground-muted">
          Select an employee to manage their records.
        </p>
      )}
    </DashboardLayout>
  );
}
