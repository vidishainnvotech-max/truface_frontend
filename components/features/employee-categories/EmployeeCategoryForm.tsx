"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { FormField, FormActions } from "@/components/common/Form";
import { ApiError } from "@/lib/api/errors";
import type {
  AccessRiskLevel,
  EmployeeCategory,
  EmployeeCategoryFormValues,
} from "@/types/employees";
import type { SelectOption } from "@/types/ui";

export interface EmployeeCategoryFormProps {
  mode: "create" | "edit";
  category?: EmployeeCategory;
  onSubmit: (values: EmployeeCategoryFormValues) => Promise<void> | void;
  onCancel?: () => void;
}

type Errors = Partial<Record<keyof EmployeeCategoryFormValues, string>>;

const riskLevelOptions: SelectOption<AccessRiskLevel>[] = [
  { label: "Standard", value: "standard" },
  { label: "Elevated", value: "elevated" },
  { label: "Restricted", value: "restricted" },
];

const statusOptions: SelectOption<"active" | "inactive">[] = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

function categoryToFormValues(c: EmployeeCategory): EmployeeCategoryFormValues {
  return {
    code: c.code,
    name: c.name,
    categoryClass: c.categoryClass,
    description: c.description,
    attendanceRequired: c.attendanceRequired,
    shiftEligible: c.shiftEligible,
    overtimeEligible: c.overtimeEligible,
    accessRiskLevel: c.accessRiskLevel,
    status: c.status,
  };
}

const emptyValues: EmployeeCategoryFormValues = {
  code: "",
  name: "",
  categoryClass: "",
  description: "",
  attendanceRequired: true,
  shiftEligible: true,
  overtimeEligible: false,
  accessRiskLevel: "standard",
  status: "active",
};

function validate(v: EmployeeCategoryFormValues, mode: "create" | "edit"): Errors {
  const e: Errors = {};
  if (mode === "create" && !v.code.trim()) e.code = "Code is required.";
  if (!v.name.trim()) e.name = "Name is required.";
  if (!v.categoryClass.trim()) e.categoryClass = "Category class is required.";
  return e;
}

const API_ERROR_ALIASES: Record<string, keyof EmployeeCategoryFormValues> = {
  category_class: "categoryClass",
  attendance_required: "attendanceRequired",
  shift_eligible: "shiftEligible",
  overtime_eligible: "overtimeEligible",
  access_risk_level: "accessRiskLevel",
};

export function EmployeeCategoryForm({ mode, category, onSubmit, onCancel }: EmployeeCategoryFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = React.useState<EmployeeCategoryFormValues>(
    mode === "edit" && category ? categoryToFormValues(category) : emptyValues
  );
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);

  const set = <K extends keyof EmployeeCategoryFormValues>(key: K, value: EmployeeCategoryFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const applyApiErrors = (err: unknown) => {
    if (!(err instanceof ApiError) || !err.errors) return;
    const mapped: Errors = {};
    for (const [key, messages] of Object.entries(err.errors)) {
      const target = API_ERROR_ALIASES[key] ?? (key in emptyValues ? (key as keyof EmployeeCategoryFormValues) : null);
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
      toast.success(mode === "create" ? "Category created successfully" : "Category updated successfully");
    } catch (err) {
      applyApiErrors(err);
      toast.error(err instanceof Error ? err.message : "Request failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = onCancel ?? (() => router.push("/employee-categories"));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card padding="lg">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {mode === "create" && (
            <FormField label="Code" htmlFor="cat-code" required error={errors.code}>
              <Input
                id="cat-code"
                value={values.code}
                onChange={(e) => set("code", e.target.value)}
                placeholder="e.g. STAFF01"
                invalid={Boolean(errors.code)}
                disabled={submitting}
              />
            </FormField>
          )}
          <FormField label="Name" htmlFor="cat-name" required error={errors.name}>
            <Input
              id="cat-name"
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. General Staff"
              invalid={Boolean(errors.name)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Category Class" htmlFor="cat-class" required error={errors.categoryClass}>
            <Input
              id="cat-class"
              value={values.categoryClass}
              onChange={(e) => set("categoryClass", e.target.value)}
              placeholder="e.g. staff"
              invalid={Boolean(errors.categoryClass)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Access Risk Level" htmlFor="cat-risk">
            <Select<AccessRiskLevel>
              id="cat-risk"
              options={riskLevelOptions}
              value={values.accessRiskLevel}
              onChange={(v) => set("accessRiskLevel", v)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Description" htmlFor="cat-description" className="sm:col-span-2">
            <textarea
              id="cat-description"
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Describe this employee category…"
              disabled={submitting}
              rows={3}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-60"
            />
          </FormField>
          <FormField label="Company ID (optional)" htmlFor="cat-company" error={errors.companyId}>
            <Input
              id="cat-company"
              type="number"
              value={values.companyId ?? ""}
              onChange={(e) => set("companyId", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Statutory Classification (optional)" htmlFor="cat-statutory" error={errors.statutoryClassification}>
            <Input
              id="cat-statutory"
              value={values.statutoryClassification ?? ""}
              onChange={(e) => set("statutoryClassification", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Color Hex (optional)" htmlFor="cat-color" error={errors.colorHex}>
            <Input
              id="cat-color"
              value={values.colorHex ?? ""}
              onChange={(e) => set("colorHex", e.target.value)}
              placeholder="#2563eb"
              disabled={submitting}
            />
          </FormField>
          <FormField label="Sort Order (optional)" htmlFor="cat-sort" error={errors.sortOrder}>
            <Input
              id="cat-sort"
              type="number"
              value={values.sortOrder ?? ""}
              onChange={(e) => set("sortOrder", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Effective From (optional)" htmlFor="cat-from" error={errors.effectiveFrom}>
            <Input
              id="cat-from"
              type="date"
              value={values.effectiveFrom ?? ""}
              onChange={(e) => set("effectiveFrom", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Effective To (optional)" htmlFor="cat-to" error={errors.effectiveTo}>
            <Input
              id="cat-to"
              type="date"
              value={values.effectiveTo ?? ""}
              onChange={(e) => set("effectiveTo", e.target.value)}
              disabled={submitting}
            />
          </FormField>
          <FormField label="Status" htmlFor="cat-status">
            <Select<"active" | "inactive">
              id="cat-status"
              options={statusOptions}
              value={values.status}
              onChange={(v) => set("status", v)}
              disabled={submitting}
            />
          </FormField>
          <div className="space-y-3 pt-6">
            <Switch
              checked={values.attendanceRequired}
              onChange={(checked) => set("attendanceRequired", checked)}
              disabled={submitting}
              label="Attendance required"
            />
            <Switch
              checked={values.shiftEligible}
              onChange={(checked) => set("shiftEligible", checked)}
              disabled={submitting}
              label="Shift eligible"
            />
            <Switch
              checked={values.overtimeEligible}
              onChange={(checked) => set("overtimeEligible", checked)}
              disabled={submitting}
              label="Overtime eligible"
            />
          </div>
        </div>

        <FormActions className="mt-8 border-t border-border pt-6">
          <Button variant="ghost" onClick={cancel} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} className="bg-cta text-white hover:bg-cta-hover active:bg-cta-active">
            {mode === "create" ? "Create Category" : "Update Category"}
          </Button>
        </FormActions>
      </Card>
    </form>
  );
}
