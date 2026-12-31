"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { DatePicker } from "@/components/ui/DatePicker";
import { useToast } from "@/components/ui/Toast";
import { FormField, FormActions } from "@/components/common/Form";
import { ApiError } from "@/lib/api/errors";
import type { EmployeeGroup, EmployeeGroupFormValues, EmployeeGroupType } from "@/types/employees";
import type { SelectOption } from "@/types/ui";

export interface EmployeeGroupFormProps {
  mode: "create" | "edit";
  group?: EmployeeGroup;
  onSubmit: (values: EmployeeGroupFormValues) => Promise<void> | void;
  onCancel?: () => void;
}

type Errors = Partial<Record<keyof EmployeeGroupFormValues, string>>;

const groupTypeOptions: SelectOption<EmployeeGroupType>[] = [
  { label: "General", value: "general" },
  { label: "Department", value: "department" },
  { label: "Project", value: "project" },
  { label: "Shift", value: "shift" },
  { label: "Custom", value: "custom" },
];

const statusOptions: SelectOption<"active" | "inactive">[] = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

function groupToFormValues(g: EmployeeGroup): EmployeeGroupFormValues {
  return {
    code: g.code,
    name: g.name,
    groupType: g.groupType,
    companyId: g.companyId !== null ? String(g.companyId) : "",
    parentGroupId: g.parentGroupId !== null ? String(g.parentGroupId) : "",
    description: g.description,
    externalCode: g.externalCode,
    sortOrder: String(g.sortOrder),
    status: g.status,
    effectiveFrom: g.effectiveFrom,
    effectiveTo: g.effectiveTo,
    settings: Object.keys(g.settings).length ? JSON.stringify(g.settings, null, 2) : "",
  };
}

const emptyValues: EmployeeGroupFormValues = {
  code: "",
  name: "",
  groupType: "general",
  companyId: "",
  parentGroupId: "",
  description: "",
  externalCode: "",
  sortOrder: "0",
  status: "active",
  effectiveFrom: "",
  effectiveTo: "",
  settings: "",
};

function validate(v: EmployeeGroupFormValues, mode: "create" | "edit"): Errors {
  const e: Errors = {};
  if (mode === "create" && !v.code.trim()) e.code = "Code is required.";
  if (!v.name.trim()) e.name = "Name is required.";
  if (v.sortOrder.trim() && !Number.isFinite(Number(v.sortOrder))) e.sortOrder = "Sort order must be a number.";
  if (v.settings.trim()) {
    try {
      const parsed = JSON.parse(v.settings);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) e.settings = "Settings must be a JSON object.";
    } catch {
      e.settings = "Settings must be valid JSON.";
    }
  }
  return e;
}

const API_ERROR_ALIASES: Record<string, keyof EmployeeGroupFormValues> = {
  group_type: "groupType",
  external_code: "externalCode",
  sort_order: "sortOrder",
  effective_from: "effectiveFrom",
  effective_to: "effectiveTo",
};

export function EmployeeGroupForm({ mode, group, onSubmit, onCancel }: EmployeeGroupFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = React.useState<EmployeeGroupFormValues>(
    mode === "edit" && group ? groupToFormValues(group) : emptyValues
  );
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const set = <K extends keyof EmployeeGroupFormValues>(key: K, value: EmployeeGroupFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const applyApiErrors = (err: unknown) => {
    if (!(err instanceof ApiError) || !err.errors) return;
    const mapped: Errors = {};
    for (const [key, messages] of Object.entries(err.errors)) {
      const target = API_ERROR_ALIASES[key] ?? (key in emptyValues ? (key as keyof EmployeeGroupFormValues) : null);
      if (target && messages?.length) mapped[target] = messages[0];
    }
    if (Object.keys(mapped).length) setErrors((prev) => ({ ...prev, ...mapped }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(values, mode);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await onSubmit({ ...values, name: values.name.trim() });
      toast.success(mode === "create" ? "Group created successfully" : "Group updated successfully");
    } catch (err) {
      applyApiErrors(err);
      toast.error(err instanceof Error ? err.message : "Request failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = onCancel ?? (() => router.push("/employee-groups"));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card padding="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {mode === "create" && (
            <FormField label="Code" htmlFor="grp-code" required error={errors.code}>
              <Input
                id="grp-code"
                value={values.code}
                onChange={(e) => set("code", e.target.value)}
                placeholder="e.g. GRP01"
                invalid={Boolean(errors.code)}
                disabled={submitting}
              />
            </FormField>
          )}
          <FormField label="Name" htmlFor="grp-name" required error={errors.name}>
            <Input
              id="grp-name"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. General Employee Group"
              invalid={Boolean(errors.name)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Group Type" htmlFor="grp-type">
            <Select<EmployeeGroupType>
              id="grp-type"
              options={groupTypeOptions}
              value={values.groupType}
              onChange={(v) => set("groupType", v)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="External Code" htmlFor="grp-external" error={errors.externalCode}>
            <Input
              id="grp-external"
              value={values.externalCode}
              onChange={(e) => set("externalCode", e.target.value)}
              placeholder="e.g. GRP001"
              invalid={Boolean(errors.externalCode)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Sort Order" htmlFor="grp-sort" error={errors.sortOrder}>
            <Input
              id="grp-sort"
              type="number"
              value={values.sortOrder}
              onChange={(e) => set("sortOrder", e.target.value)}
              invalid={Boolean(errors.sortOrder)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Company ID (optional)" htmlFor="grp-company" error={errors.companyId}>
            <Input
              id="grp-company"
              type="number"
              value={values.companyId ?? ""}
              onChange={(e) => set("companyId", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Parent Group ID (optional)" htmlFor="grp-parent" error={errors.parentGroupId}>
            <Input
              id="grp-parent"
              type="number"
              value={values.parentGroupId ?? ""}
              onChange={(e) => set("parentGroupId", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Status" htmlFor="grp-status">
            <Select<"active" | "inactive">
              id="grp-status"
              options={statusOptions}
              value={values.status}
              onChange={(v) => set("status", v)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Effective From" htmlFor="grp-from">
            <DatePicker
              id="grp-from"
              value={values.effectiveFrom}
              onChange={(v) => set("effectiveFrom", v)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Effective To" htmlFor="grp-to">
            <DatePicker
              id="grp-to"
              value={values.effectiveTo}
              onChange={(v) => set("effectiveTo", v)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Description" htmlFor="grp-description" className="sm:col-span-2">
            <textarea
              id="grp-description"
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Describe this employee group…"
              disabled={submitting}
              rows={3}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            />
          </FormField>
          <FormField
            label="Settings (JSON)"
            htmlFor="grp-settings"
            error={errors.settings}
            hint='Optional JSON object, e.g. { "max_members": 50 }'
            className="sm:col-span-2"
          >
            <textarea
              id="grp-settings"
              value={values.settings}
              onChange={(e) => set("settings", e.target.value)}
              placeholder='{ }'
              disabled={submitting}
              rows={4}
              spellCheck={false}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-foreground placeholder:text-foreground-muted focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            />
          </FormField>
        </div>

        <FormActions className="mt-8 border-t border-border pt-6">
          <Button variant="ghost" onClick={cancel} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} className="bg-cta text-white hover:bg-cta-hover active:bg-cta-active">
            {mode === "create" ? "Create Group" : "Update Group"}
          </Button>
        </FormActions>
      </Card>
    </form>
  );
}
