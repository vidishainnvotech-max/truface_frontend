"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, type InputProps } from "@/components/ui/Input";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  ModalFieldLabel,
  ModalSectionLabel,
  modalFieldCls,
} from "@/components/features/dashboard/quick-modal-ui";
import { ApiError } from "@/lib/api/errors";
import { useAuth } from "@/context/auth-context";
import { listCompanies } from "@/lib/api/companies";
import { employeeStatusOptions } from "@/config/employee-options";
import type { SelectOption } from "@/types/ui";
import type { Employee, EmployeeFormValues, EmployeeStatus } from "@/types/employees";

export interface EmployeeFormProps {
  mode: "create" | "edit";
  employee?: Employee;
  onSubmit: (values: EmployeeFormValues) => Promise<void> | void;
  onCancel?: () => void;
  /** Edit only — PATCH current_status to "inactive". */
  onDeactivate?: () => Promise<void> | void;
}

type Errors = Partial<Record<keyof EmployeeFormValues, string>>;

/**
 * Fields mirror PDF #207 (create) / #210 (update) exactly. Company,
 * department, designation, location, category and group are NOT sent here —
 * org assignment lives on `/employee-assignments` (#187), phone on
 * `/employees/{id}/contacts` (#218), shift on `/shifts/assignments` (#377).
 */
function employeeToFormValues(e: Employee): EmployeeFormValues {
  return {
    fullName: e.fullName,
    email: e.email,
    companyId: e.companyId !== null && e.companyId !== undefined ? String(e.companyId) : "",
    payrollCode: e.payrollCode ?? "",
    legacyBiometricCode: e.legacyBiometricCode ?? "",
    sourceSystem: e.sourceSystem ?? "",
    sourceReference: e.sourceReference ?? "",
    joiningDate: e.joiningDate,
    confirmationDate: e.confirmationDate ?? "",
    probationEndDate: e.probationEndDate ?? "",
    resignationSubmittedDate: e.resignationSubmittedDate ?? "",
    lastWorkingDate: e.lastWorkingDate ?? "",
    separationReasonCode: e.separationReasonCode ?? "",
    status: e.status,
    attendanceEnabled: e.attendanceEnabled,
    accessControlEnabled: e.accessControlEnabled,
    mobileAttendanceEnabled: e.mobileAttendanceEnabled,
    password: "",
    passwordConfirmation: "",
  };
}

const emptyValues: EmployeeFormValues = {
  fullName: "",
  email: "",
  companyId: "",
  payrollCode: "",
  legacyBiometricCode: "",
  sourceSystem: "",
  sourceReference: "",
  joiningDate: "",
  confirmationDate: "",
  probationEndDate: "",
  resignationSubmittedDate: "",
  lastWorkingDate: "",
  separationReasonCode: "",
  // New employees start inactive until explicitly activated.
  status: "inactive",
  attendanceEnabled: true,
  accessControlEnabled: true,
  mobileAttendanceEnabled: false,
  password: "",
  passwordConfirmation: "",
};

const DATE_FIELDS: (keyof EmployeeFormValues)[] = [
  "joiningDate",
  "confirmationDate",
  "probationEndDate",
  "resignationSubmittedDate",
  "lastWorkingDate",
];

function validate(v: EmployeeFormValues, mode: "create" | "edit"): Errors {
  const e: Errors = {};
  if (!v.fullName.trim()) e.fullName = "Full name is required.";
  else if (v.fullName.trim().length < 3) e.fullName = "Full name must be at least 3 characters.";
  if (!v.email.trim()) e.email = "Email address is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
  for (const key of DATE_FIELDS) {
    const value = v[key];
    if (typeof value === "string" && value.trim() && Number.isNaN(Date.parse(value))) {
      e[key] = "Enter a valid date.";
    }
  }
  if (!v.status) e.status = "Current status is required.";
  if (mode === "create") {
    if (!v.password) e.password = "Password is required.";
    else if (v.password.length < 8) e.password = "Password must be at least 8 characters.";
    if (!v.passwordConfirmation) e.passwordConfirmation = "Confirm your password.";
    else if (v.password !== v.passwordConfirmation) e.passwordConfirmation = "Passwords do not match.";
  }
  return e;
}

/** Password field with eye on/off visibility toggle. */
function PasswordInput(props: InputProps) {
  const [visible, setVisible] = React.useState(false);
  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      rightIcon={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="cursor-pointer text-foreground-muted transition-colors hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
}

/** Backend snake_case validation keys → form field keys. */
const API_ERROR_ALIASES: Record<string, keyof EmployeeFormValues> = {
  name: "fullName",
  full_name: "fullName",
  password_confirmation: "passwordConfirmation",
  current_status: "status",
  date_of_joining: "joiningDate",
  confirmation_date: "confirmationDate",
  probation_end_date: "probationEndDate",
  resignation_submitted_date: "resignationSubmittedDate",
  last_working_date: "lastWorkingDate",
  separation_reason_code: "separationReasonCode",
  payroll_code: "payrollCode",
  legacy_biometric_code: "legacyBiometricCode",
  source_system: "sourceSystem",
  source_reference: "sourceReference",
  company_id: "companyId",
  attendance_enabled: "attendanceEnabled",
  access_control_enabled: "accessControlEnabled",
  mobile_attendance_enabled: "mobileAttendanceEnabled",
};

export function EmployeeForm({ mode, employee, onSubmit, onCancel, onDeactivate }: EmployeeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [companyOptions, setCompanyOptions] = React.useState<SelectOption[]>([]);

  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  React.useEffect(() => {
    if (mode !== "create") return;
    let cancelled = false;
    listCompanies("", tenantNumericId)
      .then((rows) => {
        if (cancelled) return;
        setCompanyOptions(
          rows.map((r) => ({
            label: r.code ? `${String(r.code)} · ${String(r.name ?? "")}` : String(r.name ?? ""),
            value: String(r.id),
          }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tenantNumericId]);

  const [values, setValues] = React.useState<EmployeeFormValues>(
    mode === "edit" && employee ? employeeToFormValues(employee) : emptyValues
  );
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = React.useState(false);
  const [deactivating, setDeactivating] = React.useState(false);

  const set = <K extends keyof EmployeeFormValues>(key: K, value: EmployeeFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const applyApiErrors = (err: unknown) => {
    if (!(err instanceof ApiError) || !err.errors) return;
    const mapped: Errors = {};
    for (const [key, messages] of Object.entries(err.errors)) {
      const target = API_ERROR_ALIASES[key] ?? (key in emptyValues ? (key as keyof EmployeeFormValues) : null);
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
      await onSubmit({
        ...values,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        payrollCode: values.payrollCode?.trim(),
        legacyBiometricCode: values.legacyBiometricCode?.trim(),
        sourceSystem: values.sourceSystem?.trim(),
        sourceReference: values.sourceReference?.trim(),
        separationReasonCode: values.separationReasonCode?.trim(),
      });
      toast.success(mode === "create" ? "Employee created successfully" : "Employee updated successfully");
    } catch (err) {
      applyApiErrors(err);
      toast.error(err instanceof Error ? err.message : "Request failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancel = onCancel ?? (() => router.push("/employees"));

  const handleDeactivate = async () => {
    if (!onDeactivate) return;
    setDeactivating(true);
    try {
      await onDeactivate();
      toast.success(`Employee "${employee?.fullName}" deactivated`);
      setConfirmDeactivate(false);
      router.push("/employees");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed. Please try again.");
    } finally {
      setDeactivating(false);
    }
  };

  const textField = (
    key: keyof EmployeeFormValues,
    label: string,
    opts: { id: string; placeholder?: string; type?: string; required?: boolean } = { id: "" }
  ) => (
    <div key={key}>
      <ModalFieldLabel htmlFor={opts.id} required={opts.required}>
        {label}
      </ModalFieldLabel>
      <Input
        id={opts.id}
        type={opts.type ?? "text"}
        value={typeof values[key] === "string" ? (values[key] as string) : ""}
        onChange={(e) => set(key, e.target.value as never)}
        placeholder={opts.placeholder}
        invalid={Boolean(errors[key])}
        disabled={submitting}
        className={modalFieldCls}
      />
      {errors[key] && <p role="alert" className="mt-1 text-xs text-danger">{errors[key]}</p>}
    </div>
  );

  const dateField = (key: keyof EmployeeFormValues, label: string, id: string) => (
    <div key={key}>
      <ModalFieldLabel htmlFor={id}>{label}</ModalFieldLabel>
      <DatePicker
        id={id}
        value={typeof values[key] === "string" ? (values[key] as string) : ""}
        onChange={(v) => set(key, v as never)}
        disabled={submitting}
        className={modalFieldCls}
      />
      {errors[key] && <p role="alert" className="mt-1 text-xs text-danger">{errors[key]}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card padding="lg">
        <div className="space-y-8">
          <section>
            <ModalSectionLabel>Basic Information</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <ModalFieldLabel htmlFor="emp-name" required>
                  Full Name
                </ModalFieldLabel>
                <Input
                  id="emp-name"
                  required
                  value={values.fullName}
                  onChange={(e) => set("fullName", e.target.value)}
                  placeholder="e.g. Ramesh Deshmukh"
                  invalid={Boolean(errors.fullName)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.fullName && <p role="alert" className="mt-1 text-xs text-danger">{errors.fullName}</p>}
              </div>
              <div>
                <ModalFieldLabel htmlFor="emp-email" required>
                  Email Address
                </ModalFieldLabel>
                <Input
                  id="emp-email"
                  type="email"
                  required
                  value={values.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="e.g. name@truface.in"
                  invalid={Boolean(errors.email)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.email && <p role="alert" className="mt-1 text-xs text-danger">{errors.email}</p>}
              </div>
              {mode === "create" && (
                <div>
                  <ModalFieldLabel htmlFor="emp-company">Company</ModalFieldLabel>
                  <Select
                    id="emp-company"
                    options={companyOptions}
                    value={values.companyId ?? ""}
                    onChange={(v) => set("companyId", v)}
                    placeholder="Select company"
                    disabled={submitting}
                    className={modalFieldCls}
                  />
                  {errors.companyId && <p role="alert" className="mt-1 text-xs text-danger">{errors.companyId}</p>}
                </div>
              )}
            </div>
          </section>

          {mode === "create" && (
            <section>
              <ModalSectionLabel>Account Security</ModalSectionLabel>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <ModalFieldLabel htmlFor="emp-password" required>
                    Password
                  </ModalFieldLabel>
                  <PasswordInput
                    id="emp-password"
                    required
                    value={values.password}
                    onChange={(e) => set("password", e.target.value)}
                    placeholder="Min. 8 characters"
                    invalid={Boolean(errors.password)}
                    disabled={submitting}
                    className={modalFieldCls}
                  />
                  {errors.password && <p role="alert" className="mt-1 text-xs text-danger">{errors.password}</p>}
                </div>
                <div>
                  <ModalFieldLabel htmlFor="emp-password-confirm" required>
                    Confirm Password
                  </ModalFieldLabel>
                  <PasswordInput
                    id="emp-password-confirm"
                    required
                    value={values.passwordConfirmation}
                    onChange={(e) => set("passwordConfirmation", e.target.value)}
                    placeholder="Re-enter password"
                    invalid={Boolean(errors.passwordConfirmation)}
                    disabled={submitting}
                    className={modalFieldCls}
                  />
                  {errors.passwordConfirmation && (
                    <p role="alert" className="mt-1 text-xs text-danger">{errors.passwordConfirmation}</p>
                  )}
                </div>
              </div>
            </section>
          )}

          <section>
            <ModalSectionLabel>Payroll &amp; Source Details</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {textField("payrollCode", "Payroll Code", { id: "emp-payroll-code", placeholder: "e.g. PAY001" })}
              {textField("legacyBiometricCode", "Legacy Biometric Code", { id: "emp-legacy-code" })}
              {textField("sourceSystem", "Source System", { id: "emp-source-system", placeholder: "e.g. sap" })}
              {textField("sourceReference", "Source Reference", { id: "emp-source-ref" })}
            </div>
            <p className="mt-3 text-xs text-foreground-muted">
              Department, designation, location, category and group are managed under Employee Assignments; phone under Contacts.
            </p>
          </section>

          <section>
            <ModalSectionLabel>Employment Dates</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dateField("joiningDate", "Joining Date", "emp-joining")}
              {dateField("confirmationDate", "Confirmation Date", "emp-confirmation")}
              {dateField("probationEndDate", "Probation End Date", "emp-probation")}
              {dateField("resignationSubmittedDate", "Resignation Submitted", "emp-resignation")}
              {dateField("lastWorkingDate", "Last Working Date", "emp-last-working")}
              {textField("separationReasonCode", "Separation Reason Code", { id: "emp-separation" })}
            </div>
          </section>

          <section>
            <ModalSectionLabel>Status &amp; Access Flags</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <ModalFieldLabel htmlFor="emp-status" required>
                  Current Status
                </ModalFieldLabel>
                <Select<EmployeeStatus>
                  id="emp-status"
                  options={employeeStatusOptions}
                  value={values.status}
                  onChange={(v) => set("status", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.status && <p role="alert" className="mt-1 text-xs text-danger">{errors.status}</p>}
              </div>
              <div className="space-y-3 pt-1">
                <Switch
                  checked={values.attendanceEnabled}
                  onChange={(checked) => set("attendanceEnabled", checked)}
                  disabled={submitting}
                  label="Attendance enabled"
                  description="Allow this employee to record attendance"
                />
                <Switch
                  checked={values.accessControlEnabled}
                  onChange={(checked) => set("accessControlEnabled", checked)}
                  disabled={submitting}
                  label="Access control enabled"
                  description="Allow door / gate access via verification"
                />
                <Switch
                  checked={values.mobileAttendanceEnabled}
                  onChange={(checked) => set("mobileAttendanceEnabled", checked)}
                  disabled={submitting}
                  label="Mobile attendance enabled"
                  description="Allow check-in from the mobile app"
                />
              </div>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <div className="hidden flex-1 sm:block" />
          <Button variant="ghost" onClick={cancel} disabled={submitting || deactivating}>
            Cancel
          </Button>
          {mode === "edit" && (
            <Button
              variant="outline"
              className="border-danger text-danger hover:border-danger hover:bg-danger-bg active:border-danger active:bg-danger-bg active:text-danger"
              onClick={() => setConfirmDeactivate(true)}
              disabled={submitting || deactivating}
            >
              Deactivate Employee
            </Button>
          )}
          <Button
            type="submit"
            loading={submitting}
            className="bg-cta text-white hover:bg-cta-hover active:bg-cta-active"
          >
            {mode === "create" ? "Save Employee" : "Update Employee"}
          </Button>
        </div>
      </Card>

      {mode === "edit" && employee && (
        <ConfirmDialog
          open={confirmDeactivate}
          onClose={() => setConfirmDeactivate(false)}
          onConfirm={handleDeactivate}
          loading={deactivating}
          tone="danger"
          title={`Deactivate ${employee.fullName}?`}
          description="The employee will no longer be able to check in or use biometric verification. You can reactivate them later from the employees list."
          confirmLabel="Deactivate employee"
        />
      )}
    </form>
  );
}
