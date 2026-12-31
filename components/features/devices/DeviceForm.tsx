"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { deviceTypeOptions, tenantOptions } from "@/config/device-options";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { FormField } from "@/components/common/Form";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/errors";
import { listTenants } from "@/lib/api/tenants";
import { listCompanies } from "@/lib/api/companies";
import { listLocations } from "@/lib/api/locations";
import { listGates } from "@/lib/api/gates";
import { deviceModelsAdmin } from "@/lib/api/admin";
import type { DeviceFormValues, DeviceType } from "@/types/devices";
import type { Tenant } from "@/types/tenants";
import type { OrgRow } from "@/types/organization";
import type { SelectOption } from "@/types/ui";

export interface DeviceFormProps {
  mode: "create" | "edit";
  initialValues?: Partial<DeviceFormValues>;
  onSubmit: (values: DeviceFormValues) => Promise<void> | void;
  onCancel?: () => void;
  submitLabel?: string;
}

/** Fields mirror PDF #169/#171 exactly — no settings-bag extras. */
const emptyValues: DeviceFormValues = {
  serial: "",
  name: "",
  deviceType: "facial-reader",
  deviceModelId: "",
  tenantId: "",
  companyId: "",
  location: "",
  gateId: "",
  ipAddress: "",
  status: "active",
  connectionStatus: "online",
};

type Errors = Partial<Record<keyof DeviceFormValues, string>>;

function validate(v: DeviceFormValues): Errors {
  const e: Errors = {};
  if (!v.serial.trim()) e.serial = "Serial ID is required.";
  if (!v.name.trim()) e.name = "Device name is required.";
  if (!v.tenantId) e.tenantId = "Assign to a tenant.";
  if (!v.location.trim()) e.location = "Physical location is required.";
  return e;
}

/** Org API rows → select options (value = public_id, falling back to id). */
function orgRowOptions(rows: OrgRow[]): SelectOption[] {
  return rows
    .map((r) => {
      const name = String(r.name ?? r.code ?? "");
      const code = r.code ? String(r.code) : "";
      return {
        label: code && name ? `${code} · ${name}` : name || String(r.public_id ?? r.id ?? ""),
        value: String(r.public_id ?? r.id ?? ""),
      };
    })
    .filter((o) => o.value);
}

/** Backend snake_case validation keys → form field keys. */
const API_ERROR_ALIASES: Record<string, keyof DeviceFormValues> = {
  device_code: "serial",
  device_name: "name",
  serial_number: "serial",
  tenant_id: "tenantId",
  tenant_public_id: "tenantId",
  company_id: "companyId",
  location_id: "location",
  gate_id: "gateId",
  device_model_id: "deviceModelId",
  ip_address: "ipAddress",
  connection_status: "connectionStatus",
  status: "status",
};

const STATUS_OPTIONS: SelectOption[] = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

const CONNECTION_STATUS_OPTIONS: SelectOption[] = [
  { label: "Online", value: "online" },
  { label: "Offline", value: "offline" },
  { label: "Error", value: "error" },
];

export function DeviceForm({ mode, initialValues, onSubmit, onCancel, submitLabel }: DeviceFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = React.useState<DeviceFormValues>({ ...emptyValues, ...initialValues });
  const [errors, setErrors] = React.useState<Errors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [tenants, setTenants] = React.useState<Tenant[]>([]);
  const [companyOpts, setCompanyOpts] = React.useState<SelectOption[]>([]);
  const [locationOpts, setLocationOpts] = React.useState<SelectOption[]>([]);
  const [gateOpts, setGateOpts] = React.useState<SelectOption[]>([]);
  const [modelOpts, setModelOpts] = React.useState<SelectOption[]>([]);

  const set = <K extends keyof DeviceFormValues>(key: K, value: DeviceFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  React.useEffect(() => {
    let cancelled = false;
    listTenants()
      .then(({ tenants: rows }) => {
        if (!cancelled) setTenants(rows);
      })
      .catch(() => {});
    deviceModelsAdmin
      .list({ per_page: 100, page: 1 })
      .then(({ rows }) => {
        if (cancelled) return;
        setModelOpts(
          rows.map((r) => ({
            label: String(r.display_name ?? r.model_code ?? r.id ?? ""),
            value: String(r.id ?? ""),
          }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!values.tenantId) return;
    let cancelled = false;
    const tenant = tenants.find((t) => t.id === values.tenantId);
    const publicId = tenant ? tenant.id : "";
    const numericId = tenant?.numericId ?? (/^\d+$/.test(values.tenantId) ? Number(values.tenantId) : null);
    listCompanies(publicId, numericId)
      .then((rows) => {
        if (!cancelled) setCompanyOpts(orgRowOptions(rows));
      })
      .catch(() => {});
    listLocations(publicId, numericId)
      .then((rows) => {
        if (!cancelled) setLocationOpts(orgRowOptions(rows));
      })
      .catch(() => {});
    listGates(publicId, numericId)
      .then((rows) => {
        if (!cancelled) setGateOpts(orgRowOptions(rows));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.tenantId, tenants]);

  const onTenantChange = (v: string) => {
    set("tenantId", v);
    set("companyId", "");
    set("location", "");
    set("gateId", "");
    setCompanyOpts([]);
    setLocationOpts([]);
    setGateOpts([]);
  };

  const withCurrent = (opts: SelectOption[], current: string): SelectOption[] =>
    current && !opts.some((o) => o.value === current) ? [{ label: current, value: current }, ...opts] : opts;

  const tenantSelectOptions: SelectOption[] =
    tenants.length > 0
      ? [{ label: "Select tenant", value: "" }, ...tenants.map((t) => ({ label: t.name, value: t.id }))]
      : [{ label: "Select tenant", value: "" }, ...tenantOptions];
  const companySelectOptions: SelectOption[] = [
    { label: "None", value: "" },
    ...withCurrent(companyOpts, values.companyId),
  ];
  const locationSelectOptions: SelectOption[] = [
    { label: "Select location", value: "" },
    ...withCurrent(locationOpts, values.location),
  ];
  const gateSelectOptions: SelectOption[] = [{ label: "None", value: "" }, ...withCurrent(gateOpts, values.gateId)];
  const modelSelectOptions: SelectOption[] = [
    { label: "None", value: "" },
    ...withCurrent(modelOpts, values.deviceModelId),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    setFormError(null);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const mapped: Errors = {};
        for (const [key, messages] of Object.entries(err.errors)) {
          const target = API_ERROR_ALIASES[key] ?? (key in values ? (key as keyof DeviceFormValues) : null);
          if (target && messages?.length) mapped[target] = messages[0];
        }
        if (Object.keys(mapped).length) setErrors((prev) => ({ ...prev, ...mapped }));
      }
      const message = err instanceof Error ? err.message : "Failed to save device. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = onCancel ?? (() => router.back());

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && (
        <p role="alert" className="mb-5 rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger">
          {formError}
        </p>
      )}
      <div className="space-y-6">
        <Card padding="lg">
          <h3 className="mb-5 text-base font-semibold text-primary">Device Hardware Details</h3>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            <FormField label="Device Serial ID" htmlFor="serial" required error={errors.serial}>
              <Input
                id="serial"
                value={values.serial}
                onChange={(e) => set("serial", e.target.value)}
                placeholder="e.g. TF-8821-A"
                invalid={Boolean(errors.serial)}
                disabled={mode === "edit"}
                autoComplete="off"
                className="font-mono"
              />
            </FormField>

            <FormField label="Device Name" htmlFor="name" required error={errors.name}>
              <Input
                id="name"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Lobby Terminal A"
                invalid={Boolean(errors.name)}
              />
            </FormField>

            <FormField label="Device Type" htmlFor="deviceType">
              <Select<DeviceType>
                id="deviceType"
                value={values.deviceType}
                options={deviceTypeOptions}
                onChange={(v) => set("deviceType", v)}
              />
            </FormField>

            <FormField label="Device Model" htmlFor="deviceModelId" error={errors.deviceModelId}>
              <Select
                id="deviceModelId"
                value={values.deviceModelId}
                options={modelSelectOptions}
                onChange={(v) => set("deviceModelId", v)}
              />
            </FormField>

            <FormField label="IP Address" htmlFor="ipAddress" error={errors.ipAddress}>
              <Input
                id="ipAddress"
                value={values.ipAddress}
                onChange={(e) => set("ipAddress", e.target.value)}
                placeholder="e.g. 192.168.1.101"
                className="font-mono"
              />
            </FormField>
          </div>
        </Card>

        <Card padding="lg">
          <h3 className="mb-5 text-base font-semibold text-primary">Tenant &amp; Physical Assignment</h3>
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            <FormField label="Assign to Tenant" htmlFor="tenantId" required error={errors.tenantId}>
              <Select
                id="tenantId"
                value={values.tenantId}
                options={withCurrent(tenantSelectOptions, values.tenantId)}
                onChange={onTenantChange}
              />
            </FormField>

            <FormField label="Company" htmlFor="companyId" error={errors.companyId}>
              <Select
                id="companyId"
                value={values.companyId}
                options={companySelectOptions}
                onChange={(v) => set("companyId", v)}
              />
            </FormField>

            <FormField label="Physical Location" htmlFor="location" required error={errors.location}>
              <Select
                id="location"
                value={values.location}
                options={locationSelectOptions}
                onChange={(v) => set("location", v)}
              />
            </FormField>

            <FormField label="Gate" htmlFor="gateId" error={errors.gateId}>
              <Select
                id="gateId"
                value={values.gateId}
                options={gateSelectOptions}
                onChange={(v) => set("gateId", v)}
              />
            </FormField>

            <FormField label="Status" htmlFor="status" error={errors.status}>
              <Select
                id="status"
                value={values.status}
                options={STATUS_OPTIONS}
                onChange={(v) => set("status", v)}
              />
            </FormField>

            <FormField label="Connection Status" htmlFor="connectionStatus" error={errors.connectionStatus}>
              <Select
                id="connectionStatus"
                value={values.connectionStatus}
                options={CONNECTION_STATUS_OPTIONS}
                onChange={(v) => set("connectionStatus", v)}
              />
            </FormField>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
          <Button type="button" variant="secondary" onClick={cancel} disabled={submitting} className="min-w-32">
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting} className="min-w-40 bg-cta hover:bg-cta-hover">
            {submitLabel ?? (mode === "create" ? "Register Device" : "Save Changes")}
          </Button>
        </div>
      </div>
    </form>
  );
}
