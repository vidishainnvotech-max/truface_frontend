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
import type {
  AuthenticationMode,
  ConnectionType,
  Device,
  DeviceFormValues,
  DeviceListItem,
  DeviceListStatus,
  DeviceScanMode,
  DeviceType,
} from "@/types/devices";
import type {
  AttendanceApiRecord,
  AttendanceAuthMethod,
  AttendanceDetails,
  AttendanceRecord,
  AttendanceTodayLog,
  AttendanceVerification,
  LiveAttendanceEntry,
} from "@/types/attendance";
import type {
  ScreeningFormValues,
  Visit,
  VisitApprovalStep,
  VisitCheckInFormValues,
  VisitCheckInResult,
  VisitCheckOutFormValues,
  VisitCheckOutResult,
  VisitFormValues,
} from "@/types/visits";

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
 * The numeric PK may arrive as `id` or `company_id`; when the backend omits
 * both, fall back to public_id so row.id is always a usable identity for
 * tree keys and upsert matching. */
export function apiCompanyToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.company_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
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

/**
 * Tolerant ref reader for category/group links on an employee row: accepts
 * flat ids (`employee_category_id`, `category_id`, …), flat names, or nested
 * objects (`employee_category: { public_id, name }`). The backend contract
 * is unconfirmed, so every plausible spelling is honoured on read.
 */
function pickRefId(r: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const v = r[key];
    if (typeof v === "string" && v) return v;
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
    if (v && typeof v === "object") {
      const nested = v as Record<string, unknown>;
      const nid = nested.public_id ?? nested.id;
      if (typeof nid === "string" && nid) return nid;
      if (typeof nid === "number" && Number.isFinite(nid)) return String(nid);
    }
  }
  return null;
}

function pickRefName(r: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = r[key];
    if (typeof v === "string" && v) return v;
    if (v && typeof v === "object") {
      const nested = v as Record<string, unknown>;
      for (const nk of ["name", "code", "public_id", "id"]) {
        const nv = nested[nk];
        if (typeof nv === "string" && nv) return nv;
        if (typeof nv === "number" && Number.isFinite(nv)) return String(nv);
      }
    }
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
    categoryId: pickRefId(r, "employee_category_id", "category_id", "employee_category", "category"),
    categoryName: pickRefName(r, "employee_category_name", "category_name", "employee_category", "category"),
    groupId: pickRefId(r, "employee_group_id", "group_id", "employee_group", "group"),
    groupName: pickRefName(r, "employee_group_name", "group_name", "employee_group", "group"),
  };
}

/**
 * Employee form → POST/PUT /employees payload. tenant_id and employee_code
 * are NOT included — the BFF injects tenant_id and the backend generates the
 * employee code. Password fields are only included on create.
 */
export function employeeFormToApiPayload(
  values: EmployeeFormValues,
  opts: { includePassword?: boolean } = {}
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    username: values.username.trim(),
    name: values.fullName.trim(),
    email: values.email.trim(),
    // Department/location come from the tenant API dropdowns — sent as the
    // selected names, matching the read contract (`department`/`location`).
    department: values.department.trim(),
    location: values.location.trim(),
    current_status: values.status,
    date_of_joining: values.joiningDate,
    attendance_enabled: values.attendanceEnabled,
    access_control_enabled: values.accessControlEnabled,
    mobile_attendance_enabled: values.mobileAttendanceEnabled,
  };
  // Optional assignments — public ids, included only when selected.
  if (values.categoryId) payload.employee_category_id = values.categoryId;
  if (values.groupId) payload.employee_group_id = values.groupId;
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

function numericId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}

/* -------------------------------------------------------------------------- */
/* Legal entities — org entity backed by POST/PUT /legal-entities.             */
/* -------------------------------------------------------------------------- */

/** Backend legal-entity row → generic OrgRow. Numeric PK may be `id` or
 * `legal_entity_id`; otherwise public_id keeps the row addressable. */
export function apiLegalEntityToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.legal_entity_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built legal-entity OrgRow → POST/PUT /legal-entities payload.
 * company_id is the numeric company PK (or a public id the BFF resolves).
 * tenant_id is NOT included — the BFF resolves it from tenant_public_id.
 */
export function legalEntityRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    code: text("code"),
    legal_name: text("legal_name"),
    registration_number: text("registration_number"),
    tax_identifier: text("tax_identifier"),
    email: text("email"),
    phone: text("phone"),
    address_line_1: text("address_line_1"),
    address_line_2: text("address_line_2"),
    city: text("city"),
    state_code: text("state_code"),
    country_code: text("country_code") ?? "IN",
    postal_code: text("postal_code"),
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Business units — org entity backed by POST/PUT /business-units.             */
/* -------------------------------------------------------------------------- */

/** Backend business-unit row → generic OrgRow. Numeric PK may be `id` or
 * `business_unit_id`; otherwise public_id keeps the row addressable. */
export function apiBusinessUnitToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.business_unit_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built business-unit OrgRow → POST/PUT /business-units payload.
 * company_id / parent_business_unit_id may be numeric PKs or public ids the
 * BFF resolves. tenant_id is NOT included — the BFF resolves it from
 * tenant_public_id.
 */
export function businessUnitRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const sort = Number(row.sort_order ?? 0);
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    parent_business_unit_id: numericId(row.parent_business_unit_id) ?? text("parent_business_unit_id"),
    code: text("code"),
    name: text("name"),
    description: text("description"),
    sort_order: Number.isFinite(sort) ? sort : 0,
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Branches — org entity backed by POST/PUT /branches.                         */
/* -------------------------------------------------------------------------- */

/** Backend branch row → generic OrgRow. Numeric PK may be `id` or `branch_id`. */
export function apiBranchToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.branch_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built branch OrgRow → POST/PUT /branches payload.
 * company_id / legal_entity_id / business_unit_id may be numeric PKs or
 * public ids the BFF resolves. tenant_id is NOT included — the BFF resolves
 * it from tenant_public_id.
 */
export function branchRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    legal_entity_id: numericId(row.legal_entity_id) ?? text("legal_entity_id"),
    business_unit_id: numericId(row.business_unit_id) ?? text("business_unit_id"),
    code: text("code"),
    name: text("name"),
    timezone: text("timezone"),
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Locations — org entity backed by POST/PUT /locations.                       */
/* -------------------------------------------------------------------------- */

/** Backend location row → generic OrgRow. Numeric PK may be `id` or `location_id`. */
export function apiLocationToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.location_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built location OrgRow → POST/PUT /locations payload.
 * company_id / business_unit_id / plant_id / branch_id / parent_location_id
 * may be numeric PKs or public ids the BFF resolves. tenant_id is NOT
 * included — the BFF resolves it from tenant_public_id. Boolean flags are
 * passed through as real booleans; coordinate/radius fields as numbers.
 */
export function locationRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const num = (key: string): number | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const bool = (key: string): boolean => row[key] === true || row[key] === "1";
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    business_unit_id: numericId(row.business_unit_id) ?? text("business_unit_id"),
    plant_id: numericId(row.plant_id) ?? text("plant_id"),
    branch_id: numericId(row.branch_id) ?? text("branch_id"),
    parent_location_id: numericId(row.parent_location_id) ?? text("parent_location_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    location_kind: text("location_kind"),
    address_line_1: text("address_line_1"),
    address_line_2: text("address_line_2"),
    city: text("city"),
    state_code: text("state_code"),
    country_code: text("country_code"),
    postal_code: text("postal_code"),
    latitude: num("latitude"),
    longitude: num("longitude"),
    default_geofence_radius_m: num("default_geofence_radius_m"),
    timezone: text("timezone"),
    attendance_enabled: bool("attendance_enabled"),
    access_control_enabled: bool("access_control_enabled"),
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Buildings — org entity backed by POST/PUT /buildings.                       */
/* -------------------------------------------------------------------------- */

/** Backend building row → generic OrgRow. Numeric PK may be `id` or `building_id`. */
export function apiBuildingToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.building_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built building OrgRow → POST/PUT /buildings payload.
 * company_id / location_id may be numeric PKs or public ids the BFF
 * resolves. tenant_id is NOT included — the BFF resolves it from
 * tenant_public_id.
 */
export function buildingRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    location_id: numericId(row.location_id) ?? text("location_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    description: text("description"),
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Floors — org entity backed by POST/PUT /floors.                             */
/* -------------------------------------------------------------------------- */

/** Backend floor row → generic OrgRow. Numeric PK may be `id` or `floor_id`. */
export function apiFloorToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.floor_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built floor OrgRow → POST/PUT /floors payload. level_number and
 * sort_order stay numeric; tenant_id is NOT included — the BFF resolves it
 * from tenant_public_id.
 */
export function floorRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const num = (key: string, fallback = 0): number => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    location_id: numericId(row.location_id) ?? text("location_id"),
    building_id: numericId(row.building_id) ?? text("building_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    level_number: num("level_number", 0),
    sort_order: num("sort_order", 0),
    status: text("status") ?? "active",
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Zones — org entity backed by POST/PUT /zones.                               */
/* -------------------------------------------------------------------------- */

/** Backend zone row → generic OrgRow. Numeric PK may be `id` or `zone_id`. */
export function apiZoneToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.zone_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built zone OrgRow → POST/PUT /zones payload. is_restricted stays a
 * real boolean; capacity numeric; tenant_id is NOT included — the BFF
 * resolves it from tenant_public_id.
 */
export function zoneRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const num = (key: string): number | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    location_id: numericId(row.location_id) ?? text("location_id"),
    building_id: numericId(row.building_id) ?? text("building_id"),
    floor_id: numericId(row.floor_id) ?? text("floor_id"),
    parent_zone_id: numericId(row.parent_zone_id) ?? text("parent_zone_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    zone_type: text("zone_type"),
    is_restricted: row.is_restricted === true || row.is_restricted === "1",
    capacity: num("capacity"),
    status: text("status") ?? "active",
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Gates — org entity backed by POST/PUT /gates.                               */
/* -------------------------------------------------------------------------- */

/** Backend gate row → generic OrgRow. Numeric PK may be `id` or `gate_id`. */
export function apiGateToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.gate_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built gate OrgRow → POST/PUT /gates payload — matches the backend
 * contract: direction_mode, attendance_enabled, access_control_enabled and
 * is_emergency_exit are first-class columns; boolean flags are sent as real
 * booleans. tenant_id is NOT included — the BFF resolves it from
 * tenant_public_id.
 */
export function gateRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const bool = (key: string): boolean => row[key] === true || row[key] === "1";
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    location_id: numericId(row.location_id) ?? text("location_id"),
    building_id: numericId(row.building_id) ?? text("building_id"),
    floor_id: numericId(row.floor_id) ?? text("floor_id"),
    zone_id: numericId(row.zone_id) ?? text("zone_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    gate_type: text("gate_type"),
    direction_mode: text("direction_mode"),
    attendance_enabled: bool("attendance_enabled"),
    access_control_enabled: bool("access_control_enabled"),
    is_emergency_exit: bool("is_emergency_exit"),
    status: text("status") ?? "active",
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Doors — org entity backed by POST/PUT /doors.                               */
/* -------------------------------------------------------------------------- */

/** Backend door row → generic OrgRow. Numeric PK may be `id` or `door_id`. */
export function apiDoorToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.door_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built door OrgRow → POST/PUT /doors payload — matches the backend
 * contract: direction_mode, normally_locked, requires_liveness,
 * anti_passback_enabled and held_open_timeout_seconds are first-class
 * columns; boolean flags are sent as real booleans. tenant_id is NOT
 * included — the BFF resolves it from tenant_public_id.
 */
export function doorRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const bool = (key: string): boolean => row[key] === true || row[key] === "1";
  const num = (key: string, fallback: number): number => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    location_id: numericId(row.location_id) ?? text("location_id"),
    gate_id: numericId(row.gate_id) ?? text("gate_id"),
    building_id: numericId(row.building_id) ?? text("building_id"),
    floor_id: numericId(row.floor_id) ?? text("floor_id"),
    zone_id: numericId(row.zone_id) ?? text("zone_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    door_type: text("door_type"),
    direction_mode: text("direction_mode"),
    fail_mode: text("fail_mode"),
    normally_locked: bool("normally_locked"),
    requires_liveness: bool("requires_liveness"),
    anti_passback_enabled: bool("anti_passback_enabled"),
    held_open_timeout_seconds: num("held_open_timeout_seconds", 30),
    status: text("status") ?? "active",
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Departments — org entity backed by POST/PUT /departments.                   */
/* -------------------------------------------------------------------------- */

/** Backend department row → generic OrgRow. Numeric PK may be `id` or `department_id`. */
export function apiDepartmentToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.department_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built department OrgRow → POST/PUT /departments payload.
 * company_id / business_unit_id / plant_id / branch_id / location_id /
 * parent_department_id may be numeric PKs or public ids the BFF resolves.
 * tenant_id is NOT included — the BFF resolves it from tenant_public_id.
 * department_type is not on the form as a free value yet — defaults to the
 * backend's documented "internal".
 */
export function departmentRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const sort = Number(row.sort_order ?? 0);
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    business_unit_id: numericId(row.business_unit_id) ?? text("business_unit_id"),
    plant_id: numericId(row.plant_id) ?? text("plant_id"),
    branch_id: numericId(row.branch_id) ?? text("branch_id"),
    location_id: numericId(row.location_id) ?? text("location_id"),
    parent_department_id: numericId(row.parent_department_id) ?? text("parent_department_id"),
    code: text("code"),
    name: text("name"),
    reference_id: text("reference_id"),
    department_type: text("department_type") ?? "internal",
    description: text("description"),
    sort_order: Number.isFinite(sort) ? sort : 0,
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
    settings: {},
  };
}

/* -------------------------------------------------------------------------- */
/* Grades — org entity backed by POST/PUT /grades.                             */
/* -------------------------------------------------------------------------- */

/** Backend grade row → generic OrgRow. Numeric PK may be `id` or `grade_id`. */
export function apiGradeToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.grade_id);
  if (id !== null) return { ...r, id };
  return { ...r, id: r.public_id ?? "" };
}

/**
 * Modal-built grade OrgRow → POST/PUT /grades payload — matches the backend
 * contract (code, name, rank_order, description, status, effective dates).
 * tenant_id is NOT included — the BFF resolves it from tenant_public_id.
 */
export function gradeRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const rank = Number(row.rank_order ?? 1);
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    code: text("code"),
    name: text("name"),
    rank_order: Number.isFinite(rank) ? rank : 1,
    description: text("description"),
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
  };
}

/* -------------------------------------------------------------------------- */
/* Designations — org entity backed by POST/PUT /designations.                 */
/* -------------------------------------------------------------------------- */

/** Backend designation row → generic OrgRow. Numeric PK may be `id` or `designation_id`. */
export function apiDesignationToOrgRow(raw: unknown): OrgRow {
  const r = (raw && typeof raw === "object" ? raw : {}) as OrgRow;
  const id = numericId(r.id) ?? numericId(r.designation_id);
  // The API names the job title `title`; the UI column/config reads `name`.
  const title = typeof r.title === "string" && r.title ? r.title : undefined;
  const row: OrgRow = title !== undefined ? { ...r, name: title } : { ...r };
  row.is_managerial = row.is_managerial === true || row.is_managerial === 1 || row.is_managerial === "1";
  if (id !== null) return { ...row, id };
  return { ...row, id: r.public_id ?? "" };
}

/**
 * Modal-built designation OrgRow → POST/PUT /designations payload — matches
 * the backend contract: `title` (UI stores it as `name`), `is_managerial` and
 * `grade_id` are first-class columns. tenant_id is NOT included — the BFF
 * resolves it from tenant_public_id.
 */
export function designationRowToApiPayload(row: OrgRow): Record<string, unknown> {
  const text = (key: string): string | null => {
    const v = row[key];
    if (v === null || v === undefined || v === "") return null;
    return String(v);
  };
  const bool = (key: string): boolean =>
    row[key] === true || row[key] === 1 || row[key] === "1";
  const sort = Number(row.sort_order ?? 0);
  return {
    company_id: numericId(row.company_id) ?? text("company_id"),
    grade_id: numericId(row.grade_id) ?? text("grade_id"),
    code: text("code"),
    title: text("name"),
    description: text("description"),
    is_managerial: bool("is_managerial"),
    sort_order: Number.isFinite(sort) ? sort : 0,
    status: text("status") ?? "active",
    effective_from: text("effective_from"),
    effective_to: text("effective_to"),
  };
}

/* -------------------------------------------------------------------------- */
/* Devices — module entity backed by POST/PUT /devices (mirrors super-admin).  */
/* The backend contract is snake_case columns + a `settings` JSON bag; this   */
/* admin's UI type is camelCase, so these mappers adapt between the two and   */
/* park UI-only fields (secret key, endpoints, sync flags…) inside settings.  */
/* -------------------------------------------------------------------------- */

const DEVICE_TYPE_TO_API: Record<DeviceType, string> = {
  "facial-reader": "face_recognizer",
  "rfid-reader": "rfid_reader",
  "access-terminal": "access_terminal",
  "ip-camera": "ip_camera",
  "biometric-panel": "biometric_panel",
};

const DEVICE_TYPE_FROM_API: Record<string, DeviceType> = {
  face_recognizer: "facial-reader",
  facial_reader: "facial-reader",
  "facial-reader": "facial-reader",
  rfid_reader: "rfid-reader",
  "rfid-reader": "rfid-reader",
  access_terminal: "access-terminal",
  "access-terminal": "access-terminal",
  ip_camera: "ip-camera",
  "ip-camera": "ip-camera",
  biometric_panel: "biometric-panel",
  "biometric-panel": "biometric-panel",
  qr_scanner: "access-terminal",
};

const KNOWN_CONNECTION_TYPES: ConnectionType[] = ["ethernet", "wifi", "cellular"];
const KNOWN_AUTH_MODES: AuthenticationMode[] = ["hybrid-local-cloud", "cloud-only", "local-only"];

/** Backend device row → UI Device. */
export function apiDeviceToDevice(raw: unknown): Device {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const settings =
    r.settings && typeof r.settings === "object" && !Array.isArray(r.settings)
      ? (r.settings as Record<string, unknown>)
      : {};
  const str = (v: unknown, d = ""): string => (typeof v === "string" && v ? v : d);
  const numStr = (v: unknown): string => {
    const n = numericId(v);
    return n !== null ? String(n) : str(v).trim();
  };
  const connType = str(settings.connection_type, "ethernet");
  const authMode = str(settings.authentication_mode, "hybrid-local-cloud");
  const statusRaw = str(r.status, "active");
  return {
    id: str(r.public_id) || numStr(r.id) || str(r.device_id),
    serial: str(r.serial_number) || str(r.device_code),
    name: str(r.device_name) || str(r.name),
    deviceType: DEVICE_TYPE_FROM_API[str(r.device_type)] ?? "facial-reader",
    model: str(settings.model) || str(r.model),
    tenant: "",
    tenantId: numStr(r.tenant_id) || str(r.tenant_public_id),
    location: numStr(r.location_id) || str(r.location),
    floor: str(settings.floor),
    ipAddress: str(r.ip_address),
    macAddress: str(settings.mac_address),
    connectionType: (KNOWN_CONNECTION_TYPES as string[]).includes(connType) ? (connType as ConnectionType) : "ethernet",
    httpEndpoint: str(settings.http_endpoint),
    deviceSecretKey: str(settings.device_secret_key),
    apiEndpoint: str(settings.api_endpoint),
    syncInterval: typeof settings.sync_interval === "number" && Number.isFinite(settings.sync_interval) ? settings.sync_interval : 15,
    authenticationMode: (KNOWN_AUTH_MODES as string[]).includes(authMode) ? (authMode as AuthenticationMode) : "hybrid-local-cloud",
    storageCapacity: str(settings.storage_capacity),
    heartbeatMonitoring: settings.heartbeat_monitoring !== false,
    autoFirmwareUpdate: settings.auto_firmware_update !== false,
    firmwareVersion: str(settings.firmware_version),
    status: (KNOWN_STATUS as string[]).includes(statusRaw) ? (statusRaw as Status) : "active",
    lastSeen: str(r.updated_at) || str(r.last_seen),
    companyId: numStr(r.company_id) || str(r.company_public_id),
    gateId: numStr(r.gate_id) || str(r.gate_public_id),
    connectionStatus: str(r.connection_status) || undefined,
  };
}

/**
 * UI device form → POST/PUT /devices payload (super-admin contract).
 * company/location/gate FKs are sent as strings (numeric-id string or ULID)
 * for the BFF to resolve; tenant splits into tenant_id / tenant_public_id.
 */
export function deviceFormToApiPayload(values: DeviceFormValues): Record<string, unknown> {
  const text = (v: string): string | null => {
    const t = v.trim();
    return t === "" ? null : t;
  };
  const settings: Record<string, unknown> = {};
  const put = (key: string, val: unknown) => {
    if (val !== null && val !== undefined && val !== "" && val !== false) settings[key] = val;
  };
  put("model", text(values.model));
  put("mac_address", text(values.macAddress));
  put("floor", text(values.floor));
  put("connection_type", values.connectionType);
  put("http_endpoint", text(values.httpEndpoint));
  put("device_secret_key", text(values.deviceSecretKey));
  put("api_endpoint", text(values.apiEndpoint));
  put("sync_interval", values.syncInterval);
  put("authentication_mode", values.authenticationMode);
  put("storage_capacity", text(values.storageCapacity));
  settings.heartbeat_monitoring = values.heartbeatMonitoring;
  settings.auto_firmware_update = values.autoFirmwareUpdate;

  const payload: Record<string, unknown> = {
    company_id: text(values.companyId),
    location_id: text(values.location),
    gate_id: text(values.gateId),
    device_code: text(values.serial),
    device_name: text(values.name),
    device_type: DEVICE_TYPE_TO_API[values.deviceType] ?? values.deviceType,
    serial_number: text(values.serial),
    ip_address: text(values.ipAddress),
    connection_status: "online",
    status: "active",
    settings,
  };
  const tenant = values.tenantId.trim();
  if (/^\d+$/.test(tenant)) payload.tenant_id = Number(tenant);
  else if (tenant) payload.tenant_public_id = tenant;
  return payload;
}

/** UI Device → form values (edit prefill). */
export function deviceToDeviceFormValues(device: Device): DeviceFormValues {
  return {
    serial: device.serial,
    name: device.name,
    deviceType: device.deviceType,
    model: device.model,
    tenantId: device.tenantId,
    companyId: device.companyId ?? "",
    location: device.location,
    gateId: device.gateId ?? "",
    floor: device.floor,
    ipAddress: device.ipAddress,
    macAddress: device.macAddress,
    connectionType: device.connectionType,
    httpEndpoint: device.httpEndpoint,
    deviceSecretKey: device.deviceSecretKey,
    apiEndpoint: device.apiEndpoint,
    syncInterval: device.syncInterval,
    authenticationMode: device.authenticationMode,
    storageCapacity: device.storageCapacity,
    heartbeatMonitoring: device.heartbeatMonitoring,
    autoFirmwareUpdate: device.autoFirmwareUpdate,
  };
}

/** UI Device → list-table row (DevicesListTable shape). */
export function deviceToListItem(device: Device, locationLabel?: string): DeviceListItem {
  const scanMode: Record<DeviceType, DeviceScanMode> = {
    "facial-reader": "face-rfid",
    "rfid-reader": "rfid-only",
    "access-terminal": "fingerprint",
    "ip-camera": "face-rfid",
    "biometric-panel": "face-rfid",
  };
  const cs = device.connectionStatus;
  const status: DeviceListStatus =
    cs === "error" ? "warning" : cs === "offline" ? "offline" : device.status === "active" ? "online" : "offline";
  return {
    id: device.id,
    serial: device.serial,
    name: device.name,
    location: locationLabel || device.location,
    typeLabel: scanMode[device.deviceType] ?? "face-rfid",
    lastSync: device.lastSeen,
    pendingQueue: 0,
    status,
  };
}

/* -------------------------------------------------------------------------- */
/* Attendance — /attendance, /attendance/check-in, /attendance/check-out.      */
/* Backend rows are camelCase-mapped here; UI adapters below project an      */
/* AttendanceApiRecord (plus optional employee enrichment) onto the existing  */
/* attendance table/panel shapes.                                             */
/* -------------------------------------------------------------------------- */

/** Backend attendance row → AttendanceApiRecord. */
export function apiAttendanceToRecord(raw: unknown): AttendanceApiRecord {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const emp =
    r.employee && typeof r.employee === "object" ? (r.employee as Record<string, unknown>) : null;
  const str = (v: unknown, d = ""): string => (typeof v === "string" && v ? v : d);
  const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
  const nullableStr = (v: unknown): string | null =>
    typeof v === "string" && v ? v : null;
  return {
    id: str(r.public_id) || String(numericId(r.id) ?? ""),
    numericId: numericId(r.id),
    tenantId: numericId(r.tenant_id),
    employeeId: numericId(r.employee_id),
    employeePublicId: str(r.employee_public_id) || str(emp?.public_id),
    employeeName: str(r.employee_name) || str(emp?.name) || undefined,
    department: str(r.department) || str(emp?.department) || undefined,
    location: str(r.location) || undefined,
    attendanceDate: str(r.attendance_date),
    checkInAt: nullableStr(r.check_in_at),
    checkOutAt: nullableStr(r.check_out_at),
    checkInSource: nullableStr(r.check_in_source),
    checkOutSource: nullableStr(r.check_out_source),
    devicePublicId: nullableStr(r.device_public_id),
    status: str(r.status, "present"),
    lateMinutes: num(r.late_minutes),
    earlyDepartureMinutes: num(r.early_departure_minutes),
    workedMinutes: num(r.worked_minutes),
    remarks: nullableStr(r.remarks),
    recordVersion: num(r.record_version, 1),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

function fmtDateOnly(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : d.toISOString().slice(0, 10);
}

function fmtTimeOnly(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("en-US");
}

function fmtDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

function methodFromSource(source: string | null): AttendanceAuthMethod {
  const s = (source ?? "").toLowerCase();
  if (s.includes("face")) return "face";
  if (s.includes("rfid")) return "rfid";
  if (s.includes("finger")) return "fingerprint";
  if (s.includes("gps")) return "gps";
  return "none";
}

function verificationFromRecord(r: AttendanceApiRecord): AttendanceVerification {
  if (r.status === "absent") return "absent";
  if (!r.checkInAt) return "absent";
  return r.lateMinutes > 0 ? "late-entry" : "on-time";
}

export interface AttendanceEmployeeHint {
  employeeName?: string;
  department?: string;
  location?: string;
}

/** API record → records-table row (AttendanceRecord). */
export function apiAttendanceToListRecord(
  r: AttendanceApiRecord,
  hint?: AttendanceEmployeeHint
): AttendanceRecord {
  return {
    id: r.id,
    employeeId: r.employeePublicId || (r.employeeId !== null ? String(r.employeeId) : ""),
    employeeName: hint?.employeeName || r.employeeName || `Employee ${r.employeeId ?? ""}`.trim(),
    department: hint?.department || r.department || "—",
    date: fmtDateOnly(r.attendanceDate),
    checkIn: fmtTimeOnly(r.checkInAt),
    checkOut: fmtTimeOnly(r.checkOutAt),
    duration: fmtDuration(r.workedMinutes),
    location: hint?.location || r.location || r.devicePublicId || "—",
    method: methodFromSource(r.checkInSource),
    verification: verificationFromRecord(r),
    sync: "synced",
  };
}

/** API record → live-feed entry. */
export function apiAttendanceToLiveEntry(
  r: AttendanceApiRecord,
  hint?: AttendanceEmployeeHint
): LiveAttendanceEntry {
  const verification = verificationFromRecord(r);
  return {
    id: r.id,
    employeeId: r.employeePublicId || (r.employeeId !== null ? String(r.employeeId) : ""),
    employeeName: hint?.employeeName || r.employeeName || `Employee ${r.employeeId ?? ""}`.trim(),
    department: hint?.department || r.department || "—",
    location: hint?.location || r.location || r.devicePublicId || "—",
    method: methodFromSource(r.checkInSource),
    timestamp: fmtDateTime(r.checkInAt),
    verification: verification === "late-entry" ? "late-entry" : "on-time",
    sync: "synced",
  };
}

/** API record → overview "Today's Attendance Log" row. */
export function apiAttendanceToTodayLog(
  r: AttendanceApiRecord,
  hint?: AttendanceEmployeeHint
): AttendanceTodayLog {
  return {
    time: fmtTimeOnly(r.checkInAt),
    employeeName: hint?.employeeName || r.employeeName || `Employee ${r.employeeId ?? ""}`.trim(),
    department: hint?.department || r.department || "—",
    method: methodFromSource(r.checkInSource),
    status: r.checkInAt ? "success" : "failed",
  };
}

/** API record → detail panel shape (+ lifecycle from check-in/out events). */
export function apiAttendanceToDetails(
  r: AttendanceApiRecord,
  hint?: AttendanceEmployeeHint & { employmentType?: string; supervisor?: string; lineSegment?: string }
): AttendanceDetails {
  const record = apiAttendanceToListRecord(r, hint);
  const verification = verificationFromRecord(r);
  const lifecycle: AttendanceDetails["lifecycle"] = [];
  if (r.checkInAt) {
    lifecycle.push({
      title: "Checked In",
      timestamp: fmtDateTime(r.checkInAt),
      device: r.devicePublicId || r.checkInSource || "Manual",
      description: `Check-in recorded via ${r.checkInSource ?? "manual entry"}.`,
      tone: "success",
    });
  }
  if (r.checkOutAt) {
    lifecycle.push({
      title: "Checked Out",
      timestamp: fmtDateTime(r.checkOutAt),
      device: r.devicePublicId || r.checkOutSource || "Manual",
      description: `Check-out recorded via ${r.checkOutSource ?? "manual entry"} · worked ${fmtDuration(r.workedMinutes)}.`,
      tone: "info",
    });
  }
  return {
    record,
    profile: {
      employmentType: hint?.employmentType ?? "",
      supervisor: hint?.supervisor ?? "",
      lineSegment: hint?.lineSegment ?? hint?.location ?? r.location ?? "",
    },
    punch: {
      date: fmtDateOnly(r.attendanceDate),
      checkIn: fmtTimeOnly(r.checkInAt),
      checkOut: fmtTimeOnly(r.checkOutAt),
      totalDuration: fmtDuration(r.workedMinutes),
      method: r.checkInSource ?? "—",
      verification: verification === "late-entry" ? "Late Entry" : verification === "absent" ? "Absent" : "Verified",
      sync: "Cloud Synced",
    },
    lifecycle,
  };
}

/* -------------------------------------------------------------------------- */
/* Visits — /visits lifecycle (create → submit → approve → screening →        */
/* check-in → check-out). Tolerant reader: list/detail rows may nest the      */
/* visitor/host/location or carry them flat.                                  */
/* -------------------------------------------------------------------------- */

function visitStepToStep(raw: unknown): VisitApprovalStep {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown, d = ""): string => (typeof v === "string" && v ? v : d);
  const nullableStr = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
  return {
    id: str(r.public_id) || String(numericId(r.id) ?? ""),
    stepNo: typeof r.step_no === "number" ? r.step_no : 0,
    approverType: str(r.approver_type),
    approverUserId: numericId(r.approver_user_id),
    stepStatus: str(r.step_status),
    dueAt: nullableStr(r.due_at),
    actedAt: nullableStr(r.acted_at),
    decisionCode: nullableStr(r.decision_code),
    comment: nullableStr(r.comment),
    recordVersion: typeof r.record_version === "number" ? r.record_version : 1,
  };
}

/** Backend visit row → UI Visit. */
export function apiVisitToVisit(raw: unknown): Visit {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown, d = ""): string => (typeof v === "string" && v ? v : d);
  const obj = (v: unknown): Record<string, unknown> | null =>
    v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  const visitor = obj(r.visitor);
  const host = obj(r.host_employee) ?? obj(r.host);
  const location = obj(r.location);
  const guests = Array.isArray(r.guests) ? r.guests : [];
  return {
    id: str(r.public_id) || String(numericId(r.id) ?? ""),
    numericId: numericId(r.id),
    tenantId: numericId(r.tenant_id),
    visitType: str(r.visit_type, "visitor"),
    visitStatus: str(r.visit_status, "draft"),
    purposeCode: str(r.purpose_code),
    purposeDescription: str(r.purpose_description),
    plannedStart: str(r.planned_start),
    plannedEnd: str(r.planned_end),
    escortRequired: r.escort_required === true || r.escort_required === 1 || r.escort_required === "1",
    visitorFullName:
      str(visitor?.full_name) || str(r.visitor_full_name) || str(r.full_name) || str(r.visitor_name),
    visitorMobile: str(visitor?.mobile) || str(r.visitor_mobile) || str(r.mobile),
    visitorEmail: str(visitor?.email) || str(r.visitor_email) || str(r.email),
    hostEmployeePublicId:
      str(r.host_employee_public_id) || str(host?.public_id) || str(r.host_public_id),
    hostEmployeeName: str(r.host_employee_name) || str(host?.name) || undefined,
    locationPublicId: str(r.location_public_id) || str(location?.public_id) || str(r.location_id),
    locationName: str(r.location_name) || str(location?.name) || undefined,
    guestsCount: guests.length,
    approvalSteps: Array.isArray(r.approval_steps) ? r.approval_steps.map(visitStepToStep) : [],
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

/** datetime-local ("2026-12-24T10:00") → ISO string the backend accepts. */
function toIsoLocal(value: string): string {
  const t = value.trim();
  if (!t) return t;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? t : d.toISOString();
}

/** Visit create form → POST /visits payload (contract from API sheet row 204). */
export function visitFormToApiPayload(values: VisitFormValues): Record<string, unknown> {
  const text = (v: string): string | null => {
    const t = v.trim();
    return t === "" ? null : t;
  };
  return {
    visitor: {
      full_name: text(values.fullName),
      mobile: text(values.mobile),
      email: text(values.email),
    },
    host_employee_public_id: text(values.hostEmployeePublicId),
    location_public_id: text(values.locationPublicId),
    visit_type: values.visitType,
    purpose_code: values.purposeCode,
    purpose_description: text(values.purposeDescription),
    planned_start: values.plannedStart ? toIsoLocal(values.plannedStart) : null,
    planned_end: values.plannedEnd ? toIsoLocal(values.plannedEnd) : null,
    escort_required: values.escortRequired,
    guests: [],
  };
}

/** Screening form → POST /visits/{id}/screening payload. */
export function screeningFormToApiPayload(values: ScreeningFormValues): Record<string, unknown> {
  const text = (v: string): string | null => {
    const t = v.trim();
    return t === "" ? null : t;
  };
  return {
    check_type: values.checkType,
    provider_code: values.providerCode,
    result_code: values.resultCode,
    risk_level: values.riskLevel,
    evidence_reference: text(values.evidenceReference),
  };
}

/** Check-in form → POST /visits/{id}/check-in payload. */
export function visitCheckInToApiPayload(values: VisitCheckInFormValues): Record<string, unknown> {
  const gid = Number(values.accessGroupId);
  return {
    credential_type: values.credentialType,
    badge_printed: values.badgePrinted,
    orientation_completed: values.orientationCompleted,
    access_group_id: Number.isFinite(gid) && values.accessGroupId.trim() !== "" ? gid : null,
  };
}

/** Check-out form → POST /visits/{id}/check-out payload. */
export function visitCheckOutToApiPayload(values: VisitCheckOutFormValues): Record<string, unknown> {
  const notes = values.notes.trim();
  return {
    checkout_reason: values.checkoutReason,
    notes: notes === "" ? null : notes,
  };
}

/** Check-in response `data` → typed result (credential_secret is one-time). */
export function apiVisitCheckInResult(raw: unknown): VisitCheckInResult {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown): string => (typeof v === "string" ? v : "");
  return {
    visitPublicId: str(r.visit_public_id),
    checkinSessionPublicId: str(r.checkin_session_public_id),
    credentialPublicId: str(r.credential_public_id),
    credentialSecret: str(r.credential_secret),
    accessGrantId: numericId(r.access_grant_id),
    accessGrantStatus: str(r.access_grant_status),
  };
}

/** Check-out response `data` → typed result. */
export function apiVisitCheckOutResult(raw: unknown): VisitCheckOutResult {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown): string => (typeof v === "string" ? v : "");
  return {
    visitPublicId: str(r.visit_public_id),
    visitStatus: str(r.visit_status),
    credentialStatus: str(r.credential_status),
    accessGrantStatus: str(r.access_grant_status),
  };
}
