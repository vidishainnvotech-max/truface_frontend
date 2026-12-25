"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/common";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { FormField } from "@/components/common/Form";
import { SettingRow } from "@/components/common/SettingRow";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/errors";
import { createVisit } from "@/lib/api/visits";
import { listEmployees } from "@/lib/api/employees";
import { listLocations } from "@/lib/api/locations";
import { useAuth } from "@/context/auth-context";
import type { VisitFormValues } from "@/types/visits";
import type { SelectOption } from "@/types/ui";

type Errors = Partial<Record<keyof VisitFormValues, string>>;

const VISIT_TYPE_OPTIONS: SelectOption[] = [
  { label: "Visitor", value: "visitor" },
  { label: "Client", value: "client" },
  { label: "Vendor", value: "vendor" },
  { label: "Other", value: "other" },
];

const PURPOSE_OPTIONS: SelectOption[] = [
  { label: "Meeting", value: "MEETING" },
  { label: "Delivery", value: "DELIVERY" },
  { label: "Interview", value: "INTERVIEW" },
  { label: "Training", value: "TRAINING" },
  { label: "Other", value: "OTHER" },
];

const API_ERROR_ALIASES: Record<string, keyof VisitFormValues> = {
  "visitor.full_name": "fullName",
  full_name: "fullName",
  "visitor.mobile": "mobile",
  mobile: "mobile",
  "visitor.email": "email",
  email: "email",
  host_employee_public_id: "hostEmployeePublicId",
  location_public_id: "locationPublicId",
  visit_type: "visitType",
  purpose_code: "purposeCode",
  purpose_description: "purposeDescription",
  planned_start: "plannedStart",
  planned_end: "plannedEnd",
  escort_required: "escortRequired",
};

const DEFAULT_PLANNED_START = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 30);
  return d.toISOString().slice(0, 16);
};
const DEFAULT_PLANNED_END = () => {
  const d = new Date();
  d.setHours(d.getHours() + 2);
  return d.toISOString().slice(0, 16);
};

function validate(v: VisitFormValues): Errors {
  const e: Errors = {};
  if (!v.fullName.trim()) e.fullName = "Visitor full name is required.";
  if (!v.mobile.trim()) e.mobile = "Mobile number is required.";
  else if (v.mobile.replace(/\D/g, "").length < 10) e.mobile = "Enter a valid 10-digit mobile number.";
  if (!v.email.trim()) e.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (!v.hostEmployeePublicId) e.hostEmployeePublicId = "Select the host employee.";
  if (!v.locationPublicId) e.locationPublicId = "Select a location.";
  if (!v.plannedStart) e.plannedStart = "Planned start is required.";
  if (!v.plannedEnd) e.plannedEnd = "Planned end is required.";
  if (v.plannedStart && v.plannedEnd && new Date(v.plannedEnd) <= new Date(v.plannedStart))
    e.plannedEnd = "Planned end must be after planned start.";
  return e;
}

export default function NewVisitPage() {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  const [values, setValues] = React.useState<VisitFormValues>({
    fullName: "",
    mobile: "",
    email: "",
    hostEmployeePublicId: "",
    locationPublicId: "",
    visitType: "visitor",
    purposeCode: "MEETING",
    purposeDescription: "",
    plannedStart: DEFAULT_PLANNED_START(),
    plannedEnd: DEFAULT_PLANNED_END(),
    escortRequired: true,
  });
  const [errors, setErrors] = React.useState<Errors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [employeeOptions, setEmployeeOptions] = React.useState<SelectOption[]>([]);
  const [locationOptions, setLocationOptions] = React.useState<SelectOption[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    listEmployees()
      .then(({ employees }) => {
        if (!cancelled)
          setEmployeeOptions(
            employees.map((e) => ({
              label: e.employeeCode ? `${e.employeeCode} · ${e.fullName}` : e.fullName,
              value: e.id,
            }))
          );
      })
      .catch(() => {});
    listLocations("", tenantNumericId)
      .then((rows) => {
        if (!cancelled)
          setLocationOptions(
            rows.map((r) => ({
              label: r.code ? `${String(r.code)} · ${String(r.name ?? "")}` : String(r.name ?? ""),
              value: String(r.public_id ?? r.id ?? ""),
            })).filter((o) => o.value)
          );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tenantNumericId]);

  const set = <K extends keyof VisitFormValues>(key: K, value: VisitFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    setFormError(null);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      const visit = await createVisit(values, tenantNumericId);
      toast.success("Visit preregistered successfully");
      router.push(`/visits/${visit.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const mapped: Errors = {};
        for (const [key, messages] of Object.entries(err.errors)) {
          const target = API_ERROR_ALIASES[key] ?? (key in values ? (key as keyof VisitFormValues) : null);
          if (target && messages?.length) mapped[target] = messages[0];
        }
        if (Object.keys(mapped).length) setErrors((prev) => ({ ...prev, ...mapped }));
      }
      const message = err instanceof Error ? err.message : "Failed to create visit. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      guarded={false}
      breadcrumbs={[{ label: "Visitor Management", href: "/visits" }, { label: "New Visit" }]}
      header={<PageHeader title="Preregister Visit" description="Register an expected visitor before they arrive" />}
      width="full"
      className="space-y-5 pb-4"
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <p role="alert" className="mb-5 rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="space-y-6">
          <Card padding="lg">
            <h3 className="mb-5 text-base font-semibold text-primary">Visitor Details</h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <FormField label="Full Name" htmlFor="visitor-fullname" required error={errors.fullName}>
                <Input
                  id="visitor-fullname"
                  value={values.fullName}
                  onChange={(e) => set("fullName", e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  invalid={Boolean(errors.fullName)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Mobile" htmlFor="visitor-mobile" required error={errors.mobile}>
                <Input
                  id="visitor-mobile"
                  type="tel"
                  value={values.mobile}
                  onChange={(e) => set("mobile", e.target.value)}
                  placeholder="e.g. 9876543210"
                  invalid={Boolean(errors.mobile)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Email" htmlFor="visitor-email" required error={errors.email}>
                <Input
                  id="visitor-email"
                  type="email"
                  value={values.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="e.g. aarav@example.com"
                  invalid={Boolean(errors.email)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Visit Type" htmlFor="visit-type" error={errors.visitType}>
                <Select
                  id="visit-type"
                  value={values.visitType}
                  options={VISIT_TYPE_OPTIONS}
                  onChange={(v) => set("visitType", v)}
                  disabled={submitting}
                />
              </FormField>
            </div>
          </Card>

          <Card padding="lg">
            <h3 className="mb-5 text-base font-semibold text-primary">Host &amp; Visit Details</h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <FormField label="Host Employee" htmlFor="host-employee" required error={errors.hostEmployeePublicId}>
                <Select
                  id="host-employee"
                  value={values.hostEmployeePublicId}
                  options={[{ label: "Select host employee", value: "" }, ...employeeOptions]}
                  onChange={(v) => set("hostEmployeePublicId", v)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Location" htmlFor="visit-location" required error={errors.locationPublicId}>
                <Select
                  id="visit-location"
                  value={values.locationPublicId}
                  options={[{ label: "Select location", value: "" }, ...locationOptions]}
                  onChange={(v) => set("locationPublicId", v)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Purpose" htmlFor="purpose-code" error={errors.purposeCode}>
                <Select
                  id="purpose-code"
                  value={values.purposeCode}
                  options={PURPOSE_OPTIONS}
                  onChange={(v) => set("purposeCode", v)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Purpose Description" htmlFor="purpose-desc" error={errors.purposeDescription}>
                <Input
                  id="purpose-desc"
                  value={values.purposeDescription}
                  onChange={(e) => set("purposeDescription", e.target.value)}
                  placeholder="e.g. Business meeting"
                  invalid={Boolean(errors.purposeDescription)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Planned Start" htmlFor="planned-start" required error={errors.plannedStart}>
                <Input
                  id="planned-start"
                  type="datetime-local"
                  value={values.plannedStart}
                  onChange={(e) => set("plannedStart", e.target.value)}
                  invalid={Boolean(errors.plannedStart)}
                  disabled={submitting}
                />
              </FormField>
              <FormField label="Planned End" htmlFor="planned-end" required error={errors.plannedEnd}>
                <Input
                  id="planned-end"
                  type="datetime-local"
                  value={values.plannedEnd}
                  onChange={(e) => set("plannedEnd", e.target.value)}
                  invalid={Boolean(errors.plannedEnd)}
                  disabled={submitting}
                />
              </FormField>
            </div>
            <div className="mt-2 divide-y divide-border border-t border-border pt-4">
              <SettingRow title="Escort Required" description="Visitor must be accompanied by the host employee during the visit.">
                <Switch checked={values.escortRequired} onChange={(v) => set("escortRequired", v)} disabled={submitting} />
              </SettingRow>
            </div>
          </Card>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
            <Button type="button" variant="secondary" onClick={() => router.push("/visits")} disabled={submitting} className="min-w-32">
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting} className="min-w-40 bg-cta hover:bg-cta-hover">
              Preregister Visit
            </Button>
          </div>
        </div>
      </form>
    </DashboardLayout>
  );
}
