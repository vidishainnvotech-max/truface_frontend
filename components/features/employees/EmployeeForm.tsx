"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, type InputProps } from "@/components/ui/Input";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@/components/ui/Select";
import { Checkbox } from "@/components/ui/Checkbox";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  ModalFieldLabel,
  ModalSectionLabel,
  SegmentedControl,
  modalFieldCls,
} from "@/components/features/dashboard/quick-modal-ui";
import { ApiError } from "@/lib/api/errors";
import { useAuth } from "@/context/auth-context";
import { listEmployeeCategories } from "@/lib/api/employee-categories";
import { listEmployeeGroups } from "@/lib/api/employee-groups";
import { listDepartments } from "@/lib/api/departments";
import { listLocations } from "@/lib/api/locations";
import type { SelectOption } from "@/types/ui";
import {
  departmentOptions,
  employeeStatusOptions,
  locationOptions,
  securityLevelOptions,
  shiftOptions,
} from "@/config/employee-options";
import type { Employee, EmployeeFormValues, EmployeeStatus, SecurityLevel } from "@/types/employees";

export interface EmployeeFormProps {
  mode: "create" | "edit";
  employee?: Employee;
  onSubmit: (values: EmployeeFormValues) => Promise<void> | void;
  onCancel?: () => void;
  /** Edit only — PATCH current_status to "inactive". */
  onDeactivate?: () => Promise<void> | void;
}

type Errors = Partial<Record<keyof EmployeeFormValues, string>>;

function employeeToFormValues(e: Employee): EmployeeFormValues {
  return {
    username: e.username,
    fullName: e.fullName,
    email: e.email,
    phone: e.phone,
    department: e.department,
    designation: e.designation,
    joiningDate: e.joiningDate,
    location: e.location,
    employeeType: e.employeeType,
    shiftPattern: e.shiftPattern,
    biometrics: { ...e.biometrics },
    securityLevel: e.securityLevel,
    status: e.status,
    attendanceEnabled: e.attendanceEnabled,
    accessControlEnabled: e.accessControlEnabled,
    mobileAttendanceEnabled: e.mobileAttendanceEnabled,
    categoryId: e.categoryId ?? "",
    groupId: e.groupId ?? "",
    password: "",
    passwordConfirmation: "",
  };
}

const emptyValues: EmployeeFormValues = {
  username: "",
  fullName: "",
  email: "",
  phone: "",
  department: "operations",
  designation: "",
  joiningDate: "",
  location: "pune-assembly",
  employeeType: "factory",
  shiftPattern: "general",
  biometrics: { face: true, fingerprint: true, rfid: false },
  securityLevel: "two-factor",
  // New employees start inactive until explicitly activated.
  status: "inactive",
  attendanceEnabled: true,
  accessControlEnabled: true,
  mobileAttendanceEnabled: false,
  categoryId: "",
  groupId: "",
  password: "",
  passwordConfirmation: "",
};

function validate(v: EmployeeFormValues, mode: "create" | "edit"): Errors {
  const e: Errors = {};
  if (!v.username.trim()) e.username = "Username is required.";
  else if (!/^[A-Za-z0-9_.-]{3,}$/.test(v.username.trim()))
    e.username = "Use at least 3 characters: letters, numbers, _ . - only.";
  if (!v.fullName.trim()) e.fullName = "Full name is required.";
  else if (v.fullName.trim().length < 3) e.fullName = "Full name must be at least 3 characters.";
  if (!v.email.trim()) e.email = "Email address is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (!v.phone.trim()) e.phone = "Phone number is required.";
  else if (!/^\+?[0-9\s-]{10,15}$/.test(v.phone.trim()) || v.phone.replace(/\D/g, "").length < 10)
    e.phone = "Enter a valid phone number (10–15 digits).";
  if (!v.department.trim()) e.department = "Department is required.";
  if (!v.designation.trim()) e.designation = "Designation is required.";
  if (!v.joiningDate.trim()) e.joiningDate = "Joining date is required.";
  else if (Number.isNaN(Date.parse(v.joiningDate))) e.joiningDate = "Enter a valid joining date.";
  if (!v.location.trim()) e.location = "Primary location is required.";
  if (!v.employeeType) e.employeeType = "Employee type is required.";
  if (!v.shiftPattern.trim()) e.shiftPattern = "Shift pattern is required.";
  if (!v.status) e.status = "Current status is required.";
  if (!v.securityLevel) e.securityLevel = "Security verification level is required.";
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
  attendance_enabled: "attendanceEnabled",
  access_control_enabled: "accessControlEnabled",
  mobile_attendance_enabled: "mobileAttendanceEnabled",
  employee_category_id: "categoryId",
  employee_group_id: "groupId",
};

export function EmployeeForm({ mode, employee, onSubmit, onCancel, onDeactivate }: EmployeeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  // Fetched dropdown options. Departments/locations start from the static
  // config lists and are replaced by the tenant API lists when available.
  const [categoryOptions, setCategoryOptions] = React.useState<SelectOption[]>([]);
  const [groupOptions, setGroupOptions] = React.useState<SelectOption[]>([]);
  const [departmentOpts, setDepartmentOpts] = React.useState<SelectOption[]>(departmentOptions);
  const [locationOpts, setLocationOpts] = React.useState<SelectOption[]>(locationOptions);

  const envTenant = Number(process.env.NEXT_PUBLIC_TENANT_ID);
  const tenantNumericId =
    user?.tenant_id ?? user?.tenantId ?? (Number.isFinite(envTenant) && envTenant > 0 ? envTenant : null);

  React.useEffect(() => {
    let cancelled = false;
    listEmployeeCategories()
      .then(({ categories }) => {
        if (!cancelled)
          setCategoryOptions(
            categories.map((c) => ({ label: c.code ? `${c.code} · ${c.name}` : c.name, value: c.id }))
          );
      })
      .catch(() => {});
    listEmployeeGroups()
      .then(({ groups }) => {
        if (!cancelled) setGroupOptions(groups.map((g) => ({ label: g.code ? `${g.code} · ${g.name}` : g.name, value: g.id })));
      })
      .catch(() => {});
    listDepartments("", tenantNumericId)
      .then((rows) => {
        if (cancelled || rows.length === 0) return;
        setDepartmentOpts(
          rows.map((r) => {
            const name = String(r.name ?? r.code ?? "");
            return { label: String(r.code ?? "") ? `${String(r.code)} · ${name}` : name, value: name };
          }).filter((o) => o.value)
        );
      })
      .catch(() => {});
    listLocations("", tenantNumericId)
      .then((rows) => {
        if (cancelled || rows.length === 0) return;
        setLocationOpts(
          rows.map((r) => {
            const name = String(r.name ?? r.code ?? "");
            return { label: String(r.code ?? "") ? `${String(r.code)} · ${name}` : name, value: name };
          }).filter((o) => o.value)
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantNumericId]);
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
        username: values.username.trim(),
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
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

  // Keep the current value selectable even when it is not in the fetched list
  // (e.g. an archived category, or a legacy slug from older records).
  const withCurrent = (opts: SelectOption[], current: string, label?: string): SelectOption[] =>
    current && !opts.some((o) => o.value === current)
      ? [{ label: label || current, value: current }, ...opts]
      : opts;
  const categorySelectOptions: SelectOption[] = [
    { label: "None", value: "" },
    ...withCurrent(categoryOptions, values.categoryId, employee?.categoryName),
  ];
  const groupSelectOptions: SelectOption[] = [
    { label: "None", value: "" },
    ...withCurrent(groupOptions, values.groupId, employee?.groupName),
  ];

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

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card padding="lg">
        <div className="space-y-8">
          <section>
            <ModalSectionLabel>Basic Information</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <ModalFieldLabel htmlFor="emp-username" required>
                  Username
                </ModalFieldLabel>
                <Input
                  id="emp-username"
                  required
                  value={values.username}
                  onChange={(e) => set("username", e.target.value)}
                  placeholder="e.g. emp001"
                  invalid={Boolean(errors.username)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.username && <p role="alert" className="mt-1 text-xs text-danger">{errors.username}</p>}
              </div>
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
              <div>
                <ModalFieldLabel htmlFor="emp-phone" required>
                  Phone Number
                </ModalFieldLabel>
                <Input
                  id="emp-phone"
                  type="tel"
                  required
                  value={values.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  invalid={Boolean(errors.phone)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.phone && <p role="alert" className="mt-1 text-xs text-danger">{errors.phone}</p>}
              </div>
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
            <ModalSectionLabel>Employment Details</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <ModalFieldLabel htmlFor="emp-department" required>Department</ModalFieldLabel>
                <Select
                  id="emp-department"
                  options={withCurrent(departmentOpts, values.department)}
                  value={values.department}
                  onChange={(v) => set("department", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.department && <p role="alert" className="mt-1 text-xs text-danger">{errors.department}</p>}
              </div>
              <div>
                <ModalFieldLabel htmlFor="emp-designation" required>Designation</ModalFieldLabel>
                <Input
                  id="emp-designation"
                  required
                  value={values.designation}
                  onChange={(e) => set("designation", e.target.value)}
                  placeholder="e.g. Senior Plant Inspector"
                  invalid={Boolean(errors.designation)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.designation && <p role="alert" className="mt-1 text-xs text-danger">{errors.designation}</p>}
              </div>
              <div>
                <ModalFieldLabel htmlFor="emp-joining" required>Joining Date</ModalFieldLabel>
                <DatePicker
                  id="emp-joining"
                  value={values.joiningDate}
                  onChange={(v) => set("joiningDate", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.joiningDate && <p role="alert" className="mt-1 text-xs text-danger">{errors.joiningDate}</p>}
              </div>
            </div>
          </section>

          <section>
            <ModalSectionLabel>Category &amp; Group</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <ModalFieldLabel htmlFor="emp-category">Employee Category</ModalFieldLabel>
                <Select
                  id="emp-category"
                  options={categorySelectOptions}
                  value={values.categoryId}
                  onChange={(v) => set("categoryId", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.categoryId && <p role="alert" className="mt-1 text-xs text-danger">{errors.categoryId}</p>}
              </div>
              <div>
                <ModalFieldLabel htmlFor="emp-group">Employee Group</ModalFieldLabel>
                <Select
                  id="emp-group"
                  options={groupSelectOptions}
                  value={values.groupId}
                  onChange={(v) => set("groupId", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.groupId && <p role="alert" className="mt-1 text-xs text-danger">{errors.groupId}</p>}
              </div>
            </div>
          </section>

          <section>
            <ModalSectionLabel>Assignment &amp; Deployment</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <ModalFieldLabel htmlFor="emp-location" required>Primary Location</ModalFieldLabel>
                <Select
                  id="emp-location"
                  options={withCurrent(locationOpts, values.location)}
                  value={values.location}
                  onChange={(v) => set("location", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.location && <p role="alert" className="mt-1 text-xs text-danger">{errors.location}</p>}
              </div>
              <div>
                <ModalFieldLabel required>Employee Type</ModalFieldLabel>
                <SegmentedControl
                  value={values.employeeType}
                  onChange={(v) => set("employeeType", v)}
                  ariaLabel="Employee type"
                  options={[
                    { value: "factory", label: "Factory" },
                    { value: "field", label: "Field" },
                  ]}
                />
                {errors.employeeType && <p role="alert" className="mt-1 text-xs text-danger">{errors.employeeType}</p>}
              </div>
              <div>
                <ModalFieldLabel htmlFor="emp-shift" required>Shift Pattern</ModalFieldLabel>
                <Select
                  id="emp-shift"
                  options={shiftOptions}
                  value={values.shiftPattern}
                  onChange={(v) => set("shiftPattern", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.shiftPattern && <p role="alert" className="mt-1 text-xs text-danger">{errors.shiftPattern}</p>}
              </div>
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

          <section>
            <ModalSectionLabel>Attendance Security Configuration</ModalSectionLabel>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <ModalFieldLabel>Allowed Verification Methods</ModalFieldLabel>
                <div className="space-y-2.5 pt-1">
                  <Checkbox
                    label="Fingerprint Scan"
                    checked={values.biometrics.fingerprint}
                    disabled={submitting}
                    onChange={(checked) => set("biometrics", { ...values.biometrics, fingerprint: checked })}
                  />
                  <Checkbox
                    label="RFID Smartcard"
                    checked={values.biometrics.rfid}
                    disabled={submitting}
                    onChange={(checked) => set("biometrics", { ...values.biometrics, rfid: checked })}
                  />
                </div>
              </div>
              <div>
                <ModalFieldLabel htmlFor="emp-security-level" required>Security Verification Level</ModalFieldLabel>
                <Select<SecurityLevel>
                  id="emp-security-level"
                  options={securityLevelOptions}
                  value={values.securityLevel}
                  onChange={(v) => set("securityLevel", v)}
                  disabled={submitting}
                  className={modalFieldCls}
                />
                {errors.securityLevel && <p role="alert" className="mt-1 text-xs text-danger">{errors.securityLevel}</p>}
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
