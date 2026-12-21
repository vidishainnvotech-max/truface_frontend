import { TENANT_DOMAIN_SUFFIX, countryNames } from "@/config/tenant-options";
import type { IsolationMode, Tenant, TenantFormValues } from "@/types/tenants";
import type { Status } from "@/types/common";
import type { OrgRow } from "@/types/organization";
import type {
  Employee,
  EmployeeCategory,
  EmployeeCategoryFormValues,
  EmployeeFormValues,
  EmployeeGroup,
  EmployeeGroupFormValues,
  EmployeeStatus,
  EmployeeType,
  SecurityLevel,
  VerificationMethod,
} from "@/types/employees";

const KNOWN_ISOLATION: IsolationMode[] = ["shared", "dedicated", "shared-cluster", "dedicated-db", "dedicated-cluster"];
const KNOWN_STATUS: Status[] = ["active", "inactive", "suspended"];

export function apiTenantToTenant(raw: unknown): Tenant {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
  const slug = str(r.slug);
  const countryCode = str(r.country_code);
  const settings = r.settings;
  return {
    id: str(r.public_id) || str(r.id),
    numericId: typeof r.id === "number" && Number.isFinite(r.id) ? r.id : null,
    code: str(r.code),
    name: str(r.name),
    slug,
    domainSlug: slug ? `${slug}.${TENANT_DOMAIN_SUFFIX}` : "",
    status: typeof r.status === "string" && (KNOWN_STATUS as string[]).includes(r.status) ? (r.status as Status) : "active",
    isolation:
      typeof r.isolation_mode === "string" && (KNOWN_ISOLATION as string[]).includes(r.isolation_mode)
        ? (r.isolation_mode as IsolationMode)
        : "shared",
    timezone: str(r.default_timezone, "Asia/Kolkata"),
    locale: str(r.default_locale, "en"),
    region: str(r.data_residency_region),
    country: countryNames[countryCode] ?? countryCode,
    countryCode,
    plan: "—",
    users: 0,
    devices: 0,
    createdAt: str(r.created_at),
    config: settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>) : undefined,
  };
}

export function tenantFormToApiPayload(values: TenantFormValues): Record<string, unknown> {
  let settings: Record<string, unknown> = {};
  if (values.settings.trim()) {
    try {
      const parsed = JSON.parse(values.settings);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) settings = parsed;
    } catch {
      settings = {};
    }
  }
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    slug: values.slug.trim(),
    status: values.status,
    isolation_mode: values.isolation_mode,
    default_timezone: values.default_timezone,
    default_locale: values.default_locale,
    country_code: values.country_code,
    data_residency_region: values.data_residency_region,
    settings,
  };
}

/* -------------------------------------------------------------------------- */
/* Companies — org entity backed by POST/PUT /companies.                       */
/* -------------------------------------------------------------------------- */

/** Backend company row → generic OrgRow (snake_case passes through 1:1).
 * When the backend omits the numeric id, fall back to public_id so row.id
 * is always a usable identity for tree keys and upsert matching. */
export function apiCompanyToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  if (r.id === undefined || r.id === null || r.id === "") {
    return { ...r, id: r.public_id ?? "" };
  }
  return r;
}

/**
 * Modal-built company OrgRow → POST/PUT /companies payload.
 * Empty optional values become null; fiscal month is numeric; settings is an
 * object. tenant_id is NOT included — the BFF resolves the tenant's numeric
 * id server-side from tenant_public_id.
 */
export function companyRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const fiscal = Number(row.fiscal_year_start_month ?? 1);
  return {
    code: text("code"),
    name: text("name"),
    legal_name: text("legal_name"),
    trade_name: text("trade_name"),
    slug: text("slug"),
    email: text("email"),
    phone: text("phone"),
    website: text("website"),
    timezone: text("timezone"),
    default_currency: text("default_currency"),
    country_code: text("country_code"),
    fiscal_year_start_month: Number.isFinite(fiscal) && fiscal > 0 ? fiscal : 1,
    status: text("status") ?? "active",
    settings: {},
    effective_from: text("effective_from"),
  };
}

/* -------------------------------------------------------------------------- */
/* Employees — /employees                                                      */
/* -------------------------------------------------------------------------- */

const KNOWN_EMPLOYEE_STATUS: EmployeeStatus[] = ["active", "inactive", "on_leave"];
const KNOWN_EMPLOYEE_TYPE: EmployeeType[] = ["factory", "field"];
const KNOWN_SECURITY_LEVEL: SecurityLevel[] = ["two-factor", "face", "face-pin"];
const KNOWN_METHOD: VerificationMethod[] = ["face", "fingerprint", "rfid"];

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function pickStr(r: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = r[key];
    if (typeof v === "string" && v) return v;
  }
  return "";
}

/** Backend employee row → UI Employee. Tolerant of missing display-only fields. */
export function apiEmployeeToEmployee(raw: unknown): Employee {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const statusRaw = pickStr(r, "current_status", "status");
  const typeRaw = pickStr(r, "employee_type");
  const securityRaw = pickStr(r, "security_level");
  const methodRaw = pickStr(r, "method", "verification_method");
  return {
    id: pickStr(r, "public_id") || (typeof r.id === "string" ? r.id : ""),
    username: pickStr(r, "username"),
    employeeCode: pickStr(r, "employee_code"),
    tenantId: typeof r.tenant_id === "number" && Number.isFinite(r.tenant_id) ? r.tenant_id : null,
    fullName: pickStr(r, "name", "full_name"),
    email: pickStr(r, "email"),
    phone: pickStr(r, "phone"),
    department: pickStr(r, "department"),
    designation: pickStr(r, "designation"),
    joiningDate: pickStr(r, "date_of_joining", "joining_date"),
    location: pickStr(r, "location"),
    employeeType: (KNOWN_EMPLOYEE_TYPE as string[]).includes(typeRaw) ? (typeRaw as EmployeeType) : "factory",
    shiftPattern: pickStr(r, "shift_pattern") || "general",
    biometrics: {
      face: bool(r.face_enabled, true),
      fingerprint: bool(r.fingerprint_enabled, true),
      rfid: bool(r.rfid_enabled, false),
    },
    securityLevel: (KNOWN_SECURITY_LEVEL as string[]).includes(securityRaw)
      ? (securityRaw as SecurityLevel)
      : "two-factor",
    method: (KNOWN_METHOD as string[]).includes(methodRaw) ? (methodRaw as VerificationMethod) : "face",
    status: (KNOWN_EMPLOYEE_STATUS as string[]).includes(statusRaw) ? (statusRaw as EmployeeStatus) : "active",
    attendanceEnabled: bool(r.attendance_enabled, true),
    accessControlEnabled: bool(r.access_control_enabled, true),
    mobileAttendanceEnabled: bool(r.mobile_attendance_enabled, false),
    lastAttendance: pickStr(r, "last_attendance") || "—",
  };
}

/**
 * Employee form → POST/PUT /employees payload. tenant_id is NOT included —
 * the BFF injects it from NEXT_PUBLIC_TENANT_ID. Password fields are only
 * included on create.
 */
export function employeeFormToApiPayload(
  values: EmployeeFormValues,
  opts: { includePassword?: boolean } = {}
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    username: values.username.trim(),
    name: values.fullName.trim(),
    email: values.email.trim(),
    employee_code: values.employeeCode.trim(),
    current_status: values.status,
    date_of_joining: values.joiningDate,
    attendance_enabled: values.attendanceEnabled,
    access_control_enabled: values.accessControlEnabled,
    mobile_attendance_enabled: values.mobileAttendanceEnabled,
  };
  if (opts.includePassword) {
    payload.password = values.password;
    payload.password_confirmation = values.passwordConfirmation;
  }
  return payload;
}

/* -------------------------------------------------------------------------- */
/* Employee Categories — /employee-categories                                  */
/* -------------------------------------------------------------------------- */

const KNOWN_RISK_LEVELS = ["standard", "elevated", "restricted"];

export function apiEmployeeCategoryToCategory(raw: unknown): EmployeeCategory {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const risk = pickStr(r, "access_risk_level");
  const status = pickStr(r, "status");
  return {
    id: pickStr(r, "public_id") || (typeof r.id === "string" ? r.id : ""),
    tenantId: typeof r.tenant_id === "number" && Number.isFinite(r.tenant_id) ? r.tenant_id : null,
    code: pickStr(r, "code"),
    name: pickStr(r, "name"),
    categoryClass: pickStr(r, "category_class"),
    description: pickStr(r, "description"),
    attendanceRequired: bool(r.attendance_required, true),
    shiftEligible: bool(r.shift_eligible, true),
    overtimeEligible: bool(r.overtime_eligible, false),
    accessRiskLevel: (KNOWN_RISK_LEVELS as string[]).includes(risk) ? (risk as EmployeeCategory["accessRiskLevel"]) : "standard",
    status: status === "inactive" ? "inactive" : "active",
  };
}

export function employeeCategoryToApiPayload(values: EmployeeCategoryFormValues): Record<string, unknown> {
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    category_class: values.categoryClass.trim(),
    description: values.description.trim(),
    attendance_required: values.attendanceRequired,
    shift_eligible: values.shiftEligible,
    overtime_eligible: values.overtimeEligible,
    access_risk_level: values.accessRiskLevel,
    status: values.status,
  };
}

/* -------------------------------------------------------------------------- */
/* Employee Groups — /employee-groups                                          */
/* -------------------------------------------------------------------------- */

const KNOWN_GROUP_TYPES = ["general", "department", "project", "shift", "custom"];

export function apiEmployeeGroupToGroup(raw: unknown): EmployeeGroup {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const type = pickStr(r, "group_type");
  const status = pickStr(r, "status");
  const settings = r.settings;
  return {
    id: pickStr(r, "public_id") || (typeof r.id === "string" ? r.id : ""),
    tenantId: typeof r.tenant_id === "number" && Number.isFinite(r.tenant_id) ? r.tenant_id : null,
    companyId: typeof r.company_id === "number" && Number.isFinite(r.company_id) ? r.company_id : null,
    parentGroupId:
      typeof r.parent_employee_group_id === "number" && Number.isFinite(r.parent_employee_group_id)
        ? r.parent_employee_group_id
        : null,
    code: pickStr(r, "code"),
    name: pickStr(r, "name"),
    groupType: (KNOWN_GROUP_TYPES as string[]).includes(type) ? (type as EmployeeGroup["groupType"]) : "general",
    description: pickStr(r, "description"),
    externalCode: pickStr(r, "external_code"),
    sortOrder: typeof r.sort_order === "number" && Number.isFinite(r.sort_order) ? r.sort_order : 0,
    status: status === "inactive" ? "inactive" : "active",
    effectiveFrom: pickStr(r, "effective_from"),
    effectiveTo: pickStr(r, "effective_to"),
    settings: settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>) : {},
  };
}

export function employeeGroupToApiPayload(values: EmployeeGroupFormValues): Record<string, unknown> {
  let settings: Record<string, unknown> = {};
  if (values.settings.trim()) {
    try {
      const parsed = JSON.parse(values.settings);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) settings = parsed;
    } catch {
      settings = {};
    }
  }
  const sortOrder = Number(values.sortOrder);
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    group_type: values.groupType,
    description: values.description.trim(),
    external_code: values.externalCode.trim() || null,
    sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
    status: values.status,
    effective_from: values.effectiveFrom || null,
    effective_to: values.effectiveTo || null,
    settings,
  };
}
