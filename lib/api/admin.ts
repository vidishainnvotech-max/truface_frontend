import { ApiError } from "./errors";

/**
 * Typed client for every endpoint in `admin api.pdf` (407 APIs) that is not
 * already covered by a dedicated module in `lib/api/*` (employees, devices,
 * attendance punch, visits core flow, org entities). Calls go through the
 * catch-all BFF proxy at `/api/admin/...` (`app/api/admin/[...path]/route.ts`),
 * which attaches the session bearer token server-side.
 *
 * Response envelopes in the PDF are inconsistent, so the helpers below are
 * deliberately tolerant:
 * - plain lists: `{ data: [...], meta }`
 * - payroll lists: `{ data: { data: [...], total, ... } }`
 * - attendance/holiday/leave/shift lists: `{ current_page, data: [...] }`
 * - single records: `{ data: {...} }` or the record itself
 */

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;
export type Row = Record<string, unknown>;

export interface AdminEnvelope {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
  data?: unknown;
  meta?: { current_page?: number; per_page?: number; total?: number; last_page?: number };
  [key: string]: unknown;
}

export const enc = (value: string | number): string => encodeURIComponent(String(value));

export function buildQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** Normalize any PDF list envelope into rows + total. */
export function pickRows(body: unknown): Row[] {
  if (Array.isArray(body)) return body as Row[];
  if (!body || typeof body !== "object") return [];
  const b = body as AdminEnvelope;
  if (Array.isArray(b.data)) return b.data as Row[];
  if (b.data && typeof b.data === "object") {
    const nested = b.data as AdminEnvelope;
    if (Array.isArray(nested.data)) return nested.data as Row[];
  }
  return [];
}

export function pickTotal(body: unknown, fallback: number): number {
  if (!body || typeof body !== "object") return fallback;
  const b = body as AdminEnvelope;
  if (typeof b.meta?.total === "number") return b.meta.total;
  if (typeof b.total === "number") return b.total;
  if (b.data && typeof b.data === "object") {
    const nested = b.data as AdminEnvelope;
    if (typeof nested.meta?.total === "number") return nested.meta.total;
    if (typeof nested.total === "number") return nested.total;
  }
  return fallback;
}

export function pickData<T = unknown>(body: unknown): T {
  if (body && typeof body === "object" && "data" in (body as AdminEnvelope)) {
    return (body as AdminEnvelope).data as T;
  }
  return body as T;
}

/** Row identity: most resources expose `public_id`; payroll uses numeric `id`. */
export function rowId(row: Row): string {
  const candidates = [row.public_id, row.id, row.case_public_id, row.client_id];
  for (const c of candidates) {
    if (typeof c === "string" && c) return c;
    if (typeof c === "number" && Number.isFinite(c)) return String(c);
  }
  return "";
}

export interface AdminFetchOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  query?: Query;
}

export async function adminFetch<T = AdminEnvelope>(path: string, opts: AdminFetchOptions = {}): Promise<T> {
  const url = `/api/admin${path.startsWith("/") ? path : `/${path}`}${buildQuery(opts.query)}`;
  const headers: Record<string, string> = {};
  let payload: BodyInit | undefined;

  if (opts.formData) {
    payload = opts.formData;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(opts.body);
  }

  const res = await fetch(url, { method: opts.method ?? "GET", headers, body: payload });

  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin-login")) {
      window.location.href = "/admin-login";
    }
    throw new ApiError("Session expired. Please sign in again.", 401);
  }

  let parsed: unknown = null;
  try {
    parsed = await res.json();
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const errBody = (parsed ?? {}) as AdminEnvelope;
    throw new ApiError(errBody.message || `Request failed (${res.status})`, res.status, errBody.errors);
  }
  return parsed as T;
}

export interface ListResult {
  rows: Row[];
  total: number;
  body: AdminEnvelope;
}

export async function adminList(path: string, query: Query = {}): Promise<ListResult> {
  const body = await adminFetch<AdminEnvelope>(path, { query: { per_page: 15, page: 1, ...query } });
  const rows = pickRows(body);
  return { rows, total: pickTotal(body, rows.length), body };
}

export async function adminGet<T = Row>(path: string, query?: Query): Promise<T> {
  const body = await adminFetch<AdminEnvelope>(path, { query });
  return pickData<T>(body);
}

/** URL (same-origin BFF) for browser downloads: CSV exports, PDFs, images. */
export function adminUrl(path: string, query?: Query): string {
  return `/api/admin${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`;
}

/* -------------------------------------------------------------------------- */
/* Auth, admin session, MFA                                                    */
/* -------------------------------------------------------------------------- */

export const authAdmin = {
  me: () => adminGet<Row>("/auth/me"),
  adminSession: () => adminGet<Row>("/admin/session"),
  adminLogout: () => adminFetch("/admin/logout", { method: "POST" }),
  logout: () => adminFetch("/auth/logout", { method: "POST" }),
  mfaSetup: () => adminFetch<AdminEnvelope>("/mfa/setup", { method: "POST" }),
  mfaVerifySetup: (code: string) => adminFetch("/mfa/verify-setup", { method: "POST", body: { code } }),
};

/* -------------------------------------------------------------------------- */
/* Tenants                                                                     */
/* -------------------------------------------------------------------------- */

export const tenantsAdmin = {
  list: (query: Query = {}) => adminList("/tenants", query),
  get: (tenant: string | number) => adminGet<Row>(`/tenants/${enc(tenant)}`),
  createUser: (tenant: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/tenants/${enc(tenant)}/users`, { method: "POST", body }),
};

/* -------------------------------------------------------------------------- */
/* Access control                                                              */
/* -------------------------------------------------------------------------- */

type AccessKind = "groups" | "policies" | "schedules";

export const accessControl = {
  employeeAssignments: {
    list: (query: Query = {}) => adminList("/access-control/employee-assignments", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/access-control/employee-assignments", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/access-control/employee-assignments/${enc(id)}`),
    revoke: (id: string | number) =>
      adminFetch<AdminEnvelope>(`/access-control/employee-assignments/${enc(id)}/revoke`, { method: "POST" }),
  },
  groups: {
    list: (query: Query = {}) => adminList("/access-control/groups", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/access-control/groups", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/access-control/groups/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/access-control/groups/${enc(id)}`, { method: "PUT", body }),
    remove: (id: string | number) => adminFetch<AdminEnvelope>(`/access-control/groups/${enc(id)}`, { method: "DELETE" }),
  },
  policies: {
    list: (query: Query = {}) => adminList("/access-control/policies", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/access-control/policies", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/access-control/policies/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/access-control/policies/${enc(id)}`, { method: "PUT", body }),
    remove: (id: string | number) => adminFetch<AdminEnvelope>(`/access-control/policies/${enc(id)}`, { method: "DELETE" }),
  },
  schedules: {
    list: (query: Query = {}) => adminList("/access-control/schedules", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/access-control/schedules", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/access-control/schedules/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/access-control/schedules/${enc(id)}`, { method: "PUT", body }),
    remove: (id: string | number) => adminFetch<AdminEnvelope>(`/access-control/schedules/${enc(id)}`, { method: "DELETE" }),
  },
};

/** Generic CRUD over `/access-control/{kind}` — used by the workspace UI. */
export function accessEntity(kind: AccessKind) {
  return accessControl[kind];
}

/* -------------------------------------------------------------------------- */
/* Contractors (companies, workers, assignments)                              */
/* -------------------------------------------------------------------------- */

export const contractorsAdmin = {
  list: (query: Query = {}) => adminList("/admin/contractors", query),
  create: (body: Row, query?: Query) => adminFetch<AdminEnvelope>("/admin/contractors", { method: "POST", body, query }),
  get: (publicId: string | number, query?: Query) => adminGet<Row>(`/admin/contractors/${enc(publicId)}`, query),
  update: (publicId: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/contractors/${enc(publicId)}`, { method: "PUT", body, query }),
  remove: (publicId: string | number, reason: string, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/contractors/${enc(publicId)}`, { method: "DELETE", body: { reason }, query }),
  history: (publicId: string | number, query: Query = {}) =>
    adminList(`/admin/contractors/${enc(publicId)}/history`, query),
  assignments: {
    list: (contractorId: string | number, query: Query = {}) =>
      adminList(`/admin/contractors/${enc(contractorId)}/assignments`, query),
    create: (contractorId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractors/${enc(contractorId)}/assignments`, { method: "POST", body, query }),
  },
  workers: {
    list: (contractorId: string | number, query: Query = {}) =>
      adminList(`/admin/contractors/${enc(contractorId)}/workers`, query),
    create: (contractorId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractors/${enc(contractorId)}/workers`, { method: "POST", body, query }),
  },
  assignment: {
    get: (publicId: string | number, query?: Query) => adminGet<Row>(`/admin/contractor-assignments/${enc(publicId)}`, query),
    update: (publicId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractor-assignments/${enc(publicId)}`, { method: "PUT", body, query }),
    remove: (publicId: string | number, reason: string, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractor-assignments/${enc(publicId)}`, {
        method: "DELETE",
        body: { reason },
        query,
      }),
    history: (publicId: string | number, query: Query = {}) =>
      adminList(`/admin/contractor-assignments/${enc(publicId)}/history`, query),
  },
  worker: {
    get: (publicId: string | number, query?: Query) => adminGet<Row>(`/admin/contractor-workers/${enc(publicId)}`, query),
    update: (publicId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractor-workers/${enc(publicId)}`, { method: "PUT", body, query }),
    remove: (publicId: string | number, reason: string, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractor-workers/${enc(publicId)}`, { method: "DELETE", body: { reason }, query }),
    createAssignment: (publicId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/admin/contractor-workers/${enc(publicId)}/assignments`, { method: "POST", body, query }),
    history: (publicId: string | number, query: Query = {}) =>
      adminList(`/admin/contractor-workers/${enc(publicId)}/history`, query),
  },
};

/* -------------------------------------------------------------------------- */
/* Devices: commands, firmware, models, credentials, events, configurations   */
/* -------------------------------------------------------------------------- */

export const deviceCommandsAdmin = {
  list: (device: string | number, query: Query = {}) => adminList(`/admin/devices/${enc(device)}/commands`, query),
  create: (device: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/admin/devices/${enc(device)}/commands`, { method: "POST", body }),
  approve: (device: string | number, command: string | number) =>
    adminFetch<AdminEnvelope>(`/admin/devices/${enc(device)}/commands/${enc(command)}/approve`, { method: "POST" }),
  reject: (device: string | number, command: string | number) =>
    adminFetch<AdminEnvelope>(`/admin/devices/${enc(device)}/commands/${enc(command)}/reject`, { method: "POST" }),
};

export const firmwareAdmin = {
  list: (query: Query = {}) => adminList("/admin/firmware-packages", query),
  create: (formData: FormData, query?: Query) =>
    adminFetch<AdminEnvelope>("/admin/firmware-packages", { method: "POST", formData, query }),
  get: (publicId: string | number, query?: Query) => adminGet<Row>(`/admin/firmware-packages/${enc(publicId)}`, query),
  approve: (publicId: string | number, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/firmware-packages/${enc(publicId)}/approve`, { method: "POST", query }),
  release: (publicId: string | number, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/firmware-packages/${enc(publicId)}/release`, { method: "POST", query }),
  revoke: (publicId: string | number, reason: string, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/firmware-packages/${enc(publicId)}/revoke`, { method: "POST", body: { reason }, query }),
};

export const deviceModelsAdmin = {
  list: (query: Query = {}) => adminList("/device-models", query),
  create: (body: Row, query?: Query) => adminFetch<AdminEnvelope>("/device-models", { method: "POST", body, query }),
  get: (id: string | number) => adminGet<Row>(`/device-models/${enc(id)}`),
  update: (id: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/device-models/${enc(id)}`, { method: "PUT", body, query }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/device-models/${enc(id)}`, { method: "DELETE" }),
};

export const deviceCredentialsAdmin = {
  list: (query: Query = {}) => adminList("/device-credentials", query),
  create: (body: Row, query?: Query) => adminFetch<AdminEnvelope>("/device-credentials", { method: "POST", body, query }),
  get: (id: string | number) => adminGet<Row>(`/device-credentials/${enc(id)}`),
  update: (id: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/device-credentials/${enc(id)}`, { method: "PUT", body }),
  revoke: (id: string | number, reason: string) =>
    adminFetch<AdminEnvelope>(`/device-credentials/${enc(id)}/revoke`, { method: "POST", body: { reason } }),
  rotate: (id: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/device-credentials/${enc(id)}/rotate`, { method: "POST", body }),
};

export const deviceEventsAdmin = {
  list: (query: Query = {}) => adminList("/device-events", query),
  get: (publicId: string | number, query?: Query) => adminGet<Row>(`/device-events/${enc(publicId)}`, query),
};

export const deviceConfigurationsAdmin = {
  list: (device: string | number, query: Query = {}) => adminList(`/devices/${enc(device)}/configurations`, query),
  create: (device: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/devices/${enc(device)}/configurations`, { method: "POST", body }),
  get: (device: string | number, configuration: string | number) =>
    adminGet<Row>(`/devices/${enc(device)}/configurations/${enc(configuration)}`),
  update: (device: string | number, configuration: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/devices/${enc(device)}/configurations/${enc(configuration)}`, { method: "PUT", body }),
  publish: (device: string | number, configuration: string | number) =>
    adminFetch<AdminEnvelope>(`/devices/${enc(device)}/configurations/${enc(configuration)}/publish`, { method: "POST" }),
};

/* -------------------------------------------------------------------------- */
/* Reference lookups (`/admin/references/{kind}`)                              */
/* -------------------------------------------------------------------------- */

export const REFERENCE_KINDS = [
  "access-groups",
  "api-clients",
  "branches",
  "buildings",
  "business-units",
  "companies",
  "cost-centres",
  "departments",
  "designations",
  "device-configurations",
  "device-credentials",
  "device-models",
  "devices",
  "doors",
  "employee-categories",
  "employee-groups",
  "employees",
  "employment-types",
  "firmware-packages",
  "floors",
  "gates",
  "grades",
  "leave-types",
  "legal-entities",
  "locations",
  "permissions",
  "plants",
  "roles",
  "shifts",
  "tenants",
  "zones",
] as const;

export type ReferenceKind = (typeof REFERENCE_KINDS)[number];

export interface ReferenceOption {
  value: string;
  label: string;
  raw: Row;
}

/** Lookup used by form dropdowns — returns value=public_id (fallback id) + name. */
export async function referenceOptions(
  kind: ReferenceKind | string,
  query: Query = {}
): Promise<ReferenceOption[]> {
  const { rows } = await adminList(`/admin/references/${enc(kind)}`, { per_page: 100, page: 1, ...query });
  return rows.map((row) => ({
    value: (typeof row.public_id === "string" && row.public_id) || String(row.id ?? ""),
    label:
      (typeof row.name === "string" && row.name) ||
      (typeof row.title === "string" && row.title) ||
      (typeof row.display_name === "string" && row.display_name) ||
      String(row.code ?? row.id ?? ""),
    raw: row,
  }));
}

/* -------------------------------------------------------------------------- */
/* API clients                                                                 */
/* -------------------------------------------------------------------------- */

export const apiClientsAdmin = {
  list: (query: Query = {}) => adminList("/api-clients", query),
  create: (body: Row, query?: Query) => adminFetch<AdminEnvelope>("/api-clients", { method: "POST", body, query }),
  get: (id: string | number) => adminGet<Row>(`/api-clients/${enc(id)}`),
  update: (id: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/api-clients/${enc(id)}`, { method: "PUT", body }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/api-clients/${enc(id)}`, { method: "DELETE" }),
  revoke: (id: string | number, reason: string) =>
    adminFetch<AdminEnvelope>(`/api-clients/${enc(id)}/revoke`, { method: "POST", body: { reason } }),
  rotateSecret: (id: string | number) =>
    adminFetch<AdminEnvelope>(`/api-clients/${enc(id)}/rotate-secret`, { method: "POST" }),
};

/* -------------------------------------------------------------------------- */
/* Attendance extras (manual entry, summary, export)                           */
/* -------------------------------------------------------------------------- */

export const attendanceAdmin = {
  list: (query: Query = {}) => adminList("/attendance", query),
  get: (id: string | number, query?: Query) => adminGet<Row>(`/attendance/${enc(id)}`, query),
  manual: (body: Row) => adminFetch<AdminEnvelope>("/attendance/manual", { method: "POST", body }),
  summary: (query: Query = {}) => adminFetch<AdminEnvelope>("/attendance/reports/summary", { query }),
  exportUrl: (query: Query = {}) => adminUrl("/attendance/reports/export", query),
};

/* -------------------------------------------------------------------------- */
/* Org extras: plants, cost centres                                            */
/* -------------------------------------------------------------------------- */

export const plantsAdmin = {
  list: (query: Query = {}) => adminList("/plants", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/plants", { method: "POST", body }),
  get: (id: string | number) => adminGet<Row>(`/plants/${enc(id)}`),
  update: (id: string | number, body: Row) => adminFetch<AdminEnvelope>(`/plants/${enc(id)}`, { method: "PUT", body }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/plants/${enc(id)}`, { method: "DELETE" }),
};

export const costCentresAdmin = {
  list: (query: Query = {}) => adminList("/cost-centres", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/cost-centres", { method: "POST", body }),
  get: (id: string | number) => adminGet<Row>(`/cost-centres/${enc(id)}`),
  update: (id: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/cost-centres/${enc(id)}`, { method: "PUT", body }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/cost-centres/${enc(id)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Company policies                                                            */
/* -------------------------------------------------------------------------- */

export const companyPoliciesAdmin = {
  read: (companyId: string | number) => adminGet<Row>("/company-policies", { company_id: companyId }),
  save: (companyId: string | number, body: Row) =>
    adminFetch<AdminEnvelope>("/company-policies", {
      method: "POST",
      body,
      query: { company_id: companyId },
    }),
  uploadDocument: (companyId: string | number, formData: FormData) =>
    adminFetch<AdminEnvelope>("/company-policies/documents", {
      method: "POST",
      formData,
      query: { company_id: companyId },
    }),
  downloadDocumentUrl: (id: string | number, companyId: string | number) =>
    adminUrl(`/company-policies/documents/${enc(id)}`, { company_id: companyId }),
  acknowledgeDocument: (id: string | number, companyId: string | number) =>
    adminFetch<AdminEnvelope>(`/company-policies/documents/${enc(id)}`, {
      method: "POST",
      query: { company_id: companyId },
    }),
  simulate: (companyId: string | number, body: Row) =>
    adminFetch<AdminEnvelope>("/company-policies/simulate", { method: "POST", body, query: { company_id: companyId } }),
  validate: (companyId: string | number, body: Row) =>
    adminFetch<AdminEnvelope>("/company-policies/validate", { method: "POST", body, query: { company_id: companyId } }),
  getVersion: (id: string | number, companyId: string | number) =>
    adminGet<Row>(`/company-policies/versions/${enc(id)}`, { company_id: companyId }),
};

/* -------------------------------------------------------------------------- */
/* Employee assignments, employment types, employee sub-resources              */
/* -------------------------------------------------------------------------- */

export const employeeAssignmentsAdmin = {
  list: (query: Query = {}) => adminList("/employee-assignments", query),
  create: (body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>("/employee-assignments", { method: "POST", body, query }),
  get: (id: string | number, query?: Query) => adminGet<Row>(`/employee-assignments/${enc(id)}`, query),
  update: (id: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/employee-assignments/${enc(id)}`, { method: "PUT", body, query }),
  cancel: (id: string | number, reasonCode: string, query?: Query) =>
    adminFetch<AdminEnvelope>(`/employee-assignments/${enc(id)}/cancel`, {
      method: "POST",
      body: { reason_code: reasonCode },
      query,
    }),
  end: (id: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/employee-assignments/${enc(id)}/end`, { method: "POST", body, query }),
  history: (id: string | number, query: Query = {}) => adminList(`/employee-assignments/${enc(id)}/history`, query),
};

export const employmentTypesAdmin = {
  list: (query: Query = {}) => adminList("/employment-types", query),
  create: (body: Row, query?: Query) => adminFetch<AdminEnvelope>("/employment-types", { method: "POST", body, query }),
  get: (id: string | number) => adminGet<Row>(`/employment-types/${enc(id)}`),
  update: (id: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/employment-types/${enc(id)}`, { method: "PUT", body, query }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/employment-types/${enc(id)}`, { method: "DELETE" }),
};

export const employeeSubAdmin = {
  addresses: {
    list: (employeeId: string | number) => adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/addresses`),
    create: (employeeId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/addresses`, { method: "POST", body }),
    patch: (employeeId: string | number, addressId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/addresses/${enc(addressId)}`, { method: "PATCH", body }),
    remove: (employeeId: string | number, addressId: string | number, recordVersion: number) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/addresses/${enc(addressId)}`, {
        method: "DELETE",
        body: { record_version: recordVersion },
      }),
  },
  contacts: {
    list: (employeeId: string | number) => adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/contacts`),
    create: (employeeId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/contacts`, { method: "POST", body }),
  },
  documents: {
    list: (employeeId: string | number, query: Query = {}) =>
      adminList(`/employees/${enc(employeeId)}/documents`, query),
    create: (employeeId: string | number, formData: FormData) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/documents`, { method: "POST", formData }),
    get: (employeeId: string | number, documentId: string | number) =>
      adminGet<Row>(`/employees/${enc(employeeId)}/documents/${enc(documentId)}`),
    update: (employeeId: string | number, documentId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/documents/${enc(documentId)}`, { method: "PUT", body }),
    downloadUrl: (employeeId: string | number, documentId: string | number) =>
      adminUrl(`/employees/${enc(employeeId)}/documents/${enc(documentId)}/download`),
    revoke: (employeeId: string | number, documentId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/documents/${enc(documentId)}/revoke`, {
        method: "POST",
        body,
      }),
    supersede: (employeeId: string | number, documentId: string | number, formData: FormData) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/documents/${enc(documentId)}/supersede`, {
        method: "POST",
        formData,
      }),
    verify: (employeeId: string | number, documentId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/documents/${enc(documentId)}/verify`, {
        method: "POST",
        body,
      }),
  },
  emergencyContacts: {
    list: (employeeId: string | number, query: Query = {}) =>
      adminList(`/employees/${enc(employeeId)}/emergency-contacts`, query),
    create: (employeeId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/emergency-contacts`, { method: "POST", body }),
    patch: (employeeId: string | number, contactId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/emergency-contacts/${enc(contactId)}`, {
        method: "PATCH",
        body,
      }),
    remove: (employeeId: string | number, contactId: string | number, recordVersion: number) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/emergency-contacts/${enc(contactId)}`, {
        method: "DELETE",
        query: { record_version: recordVersion },
      }),
  },
  faceReference: {
    url: (employeeId: string | number) => adminUrl(`/employees/${enc(employeeId)}/face-reference`),
    upload: (employeeId: string | number, formData: FormData) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/face-reference`, { method: "POST", formData }),
  },
  profile: {
    get: (employeeId: string | number) => adminGet<Row>(`/employees/${enc(employeeId)}/profile`),
    create: (employeeId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/profile`, { method: "POST", body }),
    patch: (employeeId: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/employees/${enc(employeeId)}/profile`, { method: "PATCH", body }),
  },
  tracking: {
    currentLocations: (query: Query = {}) => adminList("/employees/current-locations", query),
    currentLocation: (employeeId: string | number) =>
      adminGet<Row>(`/employees/${enc(employeeId)}/current-location`),
    locationHistory: (employeeId: string | number, query: Query = {}) =>
      adminList(`/employees/${enc(employeeId)}/location-history`, query),
  },
};

/* -------------------------------------------------------------------------- */
/* Holidays & leave                                                            */
/* -------------------------------------------------------------------------- */

export const holidaysAdmin = {
  list: (query: Query = {}) => adminList("/holidays", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/holidays", { method: "POST", body }),
};

export const leaveAdmin = {
  balancePreview: (query: Query) => adminGet<Row>("/leave/balance", query),
  requests: {
    list: (query: Query = {}) => adminList("/leave/requests", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/leave/requests", { method: "POST", body }),
    approve: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/leave/requests/${enc(id)}/approve`, { method: "POST", body }),
    reject: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/leave/requests/${enc(id)}/reject`, { method: "POST", body }),
  },
  types: {
    list: (query: Query = {}) => adminList("/leave/types", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/leave/types", { method: "POST", body }),
  },
};

/* -------------------------------------------------------------------------- */
/* Mobile attendance policy, reviews, field visits                             */
/* -------------------------------------------------------------------------- */

export const mobileAdmin = {
  policy: {
    get: (query?: Query) => adminGet<Row>("/mobile/attendance/policy", query),
    update: (body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>("/mobile/attendance/policy", { method: "PUT", body, query }),
  },
  reviews: {
    list: (query: Query = {}) => adminList("/mobile/attendance/reviews", query),
    decide: (casePublicId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/mobile/attendance/reviews/${enc(casePublicId)}/decision`, {
        method: "POST",
        body,
        query,
      }),
    selfieUrl: (casePublicId: string | number, query?: Query) =>
      adminUrl(`/mobile/attendance/reviews/${enc(casePublicId)}/selfie`, query),
  },
  visits: {
    list: (query: Query = {}) => adminList("/mobile/visits", query),
    create: (body: Row, query?: Query) => adminFetch<AdminEnvelope>("/mobile/visits", { method: "POST", body, query }),
    update: (publicId: string | number, body: Row, query?: Query) =>
      adminFetch<AdminEnvelope>(`/mobile/visits/${enc(publicId)}`, { method: "PUT", body, query }),
    remove: (publicId: string | number, query?: Query) =>
      adminFetch<AdminEnvelope>(`/mobile/visits/${enc(publicId)}`, { method: "DELETE", query }),
    tracking: (publicId: string | number, query: Query = {}) =>
      adminList(`/mobile/visits/${enc(publicId)}/tracking`, query),
  },
};

/* -------------------------------------------------------------------------- */
/* Payroll                                                                     */
/* -------------------------------------------------------------------------- */

export const payrollAdmin = {
  dashboard: () => adminGet<Row>("/payroll/dashboard"),
  employees: (query: Query = {}) => adminList("/payroll/employees", query),
  components: {
    list: (query: Query = {}) => adminList("/payroll/components", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/components", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/payroll/components/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/payroll/components/${enc(id)}`, { method: "PUT", body }),
    remove: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/components/${enc(id)}`, { method: "DELETE" }),
  },
  salaryStructures: {
    list: (query: Query = {}) => adminList("/payroll/salary-structures", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/salary-structures", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/payroll/salary-structures/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/payroll/salary-structures/${enc(id)}`, { method: "PUT", body }),
    remove: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/salary-structures/${enc(id)}`, { method: "DELETE" }),
  },
  salaryAssignments: {
    list: (query: Query = {}) => adminList("/payroll/salary-assignments", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/salary-assignments", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/payroll/salary-assignments/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/payroll/salary-assignments/${enc(id)}`, { method: "PUT", body }),
    end: (id: string | number, effectiveTo: string) =>
      adminFetch<AdminEnvelope>(`/payroll/salary-assignments/${enc(id)}/end`, {
        method: "POST",
        body: { effective_to: effectiveTo },
      }),
  },
  adjustments: {
    list: (query: Query = {}) => adminList("/payroll/adjustments", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/adjustments", { method: "POST", body }),
    remove: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/adjustments/${enc(id)}`, { method: "DELETE" }),
  },
  loans: {
    list: (query: Query = {}) => adminList("/payroll/loans", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/loans", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/payroll/loans/${enc(id)}`),
    approve: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/loans/${enc(id)}/approve`, { method: "POST" }),
    createRepayment: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/payroll/loans/${enc(id)}/repayments`, { method: "POST", body }),
  },
  payments: {
    list: (query: Query = {}) => adminList("/payroll/payments", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/payments", { method: "POST", body }),
    fail: (id: string | number, remarks: string) =>
      adminFetch<AdminEnvelope>(`/payroll/payments/${enc(id)}/fail`, { method: "POST", body: { remarks } }),
    markPaid: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/payroll/payments/${enc(id)}/mark-paid`, { method: "POST", body }),
  },
  payslips: {
    list: (query: Query = {}) => adminList("/payroll/payslips", query),
    get: (id: string | number) => adminGet<Row>(`/payroll/payslips/${enc(id)}`),
  },
  periods: {
    list: (query: Query = {}) => adminList("/payroll/periods", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/periods", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/payroll/periods/${enc(id)}`),
    update: (id: string | number, body: Row) =>
      adminFetch<AdminEnvelope>(`/payroll/periods/${enc(id)}`, { method: "PUT", body }),
  },
  runs: {
    list: (query: Query = {}) => adminList("/payroll/runs", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/payroll/runs", { method: "POST", body }),
    get: (id: string | number) => adminGet<Row>(`/payroll/runs/${enc(id)}`),
    approve: (id: string | number, returnToReview = false) =>
      adminFetch<AdminEnvelope>(`/payroll/runs/${enc(id)}/approve`, {
        method: "POST",
        body: { return_to_review: returnToReview },
      }),
    calculate: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/runs/${enc(id)}/calculate`, { method: "POST" }),
    cancel: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/runs/${enc(id)}/cancel`, { method: "POST" }),
    finalize: (id: string | number) => adminFetch<AdminEnvelope>(`/payroll/runs/${enc(id)}/finalize`, { method: "POST" }),
  },
  reports: {
    exportData: (query: Query = {}) => adminFetch<AdminEnvelope>("/payroll/reports/export", { query }),
    summary: (query: Query = {}) => adminGet<Row>("/payroll/reports/summary", query),
  },
  statutory: {
    get: () => adminGet<Row>("/payroll/statutory-settings"),
    update: (body: Row) => adminFetch<AdminEnvelope>("/payroll/statutory-settings", { method: "PUT", body }),
  },
};

/* -------------------------------------------------------------------------- */
/* Users, roles, permissions                                                   */
/* -------------------------------------------------------------------------- */

export const usersAdmin = {
  list: (query: Query = {}) => adminList("/users", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/users", { method: "POST", body }),
  get: (id: string | number) => adminGet<Row>(`/users/${enc(id)}`),
  update: (id: string | number, body: Row) => adminFetch<AdminEnvelope>(`/users/${enc(id)}`, { method: "PUT", body }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/users/${enc(id)}`, { method: "DELETE" }),
  patchMfaAssignment: (id: string | number, mfaRequired: boolean) =>
    adminFetch<AdminEnvelope>(`/users/${enc(id)}/mfa-assignment`, { method: "PATCH", body: { mfa_required: mfaRequired } }),
};

export const rolesAdmin = {
  list: (query: Query = {}) => adminList("/roles", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/roles", { method: "POST", body }),
  get: (id: string | number) => adminGet<Row>(`/roles/${enc(id)}`),
  update: (id: string | number, body: Row) => adminFetch<AdminEnvelope>(`/roles/${enc(id)}`, { method: "PUT", body }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/roles/${enc(id)}`, { method: "DELETE" }),
  permissions: {
    list: (role: string | number) => adminFetch<AdminEnvelope>(`/roles/${enc(role)}/permissions`),
    assign: (body: Row) => adminFetch<AdminEnvelope>("/role-permissions", { method: "POST", body }),
    remove: (role: string | number, permission: string | number) =>
      adminFetch<AdminEnvelope>(`/roles/${enc(role)}/permissions/${enc(permission)}`, { method: "DELETE" }),
  },
};

export const permissionsAdmin = {
  list: (query: Query = {}) => adminList("/permissions", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/permissions", { method: "POST", body }),
  get: (id: string | number) => adminGet<Row>(`/permissions/${enc(id)}`),
  update: (id: string | number, body: Row) =>
    adminFetch<AdminEnvelope>(`/permissions/${enc(id)}`, { method: "PUT", body }),
  remove: (id: string | number) => adminFetch<AdminEnvelope>(`/permissions/${enc(id)}`, { method: "DELETE" }),
};

/* -------------------------------------------------------------------------- */
/* Shifts                                                                      */
/* -------------------------------------------------------------------------- */

export const shiftsAdmin = {
  list: (query: Query = {}) => adminList("/shifts", query),
  create: (body: Row) => adminFetch<AdminEnvelope>("/shifts", { method: "POST", body }),
  get: (id: string | number, query?: Query) => adminGet<Row>(`/shifts/${enc(id)}`, query),
  update: (id: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/shifts/${enc(id)}`, { method: "PUT", body, query }),
  remove: (id: string | number, query?: Query) =>
    adminFetch<AdminEnvelope>(`/shifts/${enc(id)}`, { method: "DELETE", query }),
  assignments: {
    list: (query: Query = {}) => adminList("/shifts/assignments", query),
    create: (body: Row) => adminFetch<AdminEnvelope>("/shifts/assignments", { method: "POST", body }),
  },
};

/* -------------------------------------------------------------------------- */
/* Employee reports, reception, temporary credentials, visit extras            */
/* -------------------------------------------------------------------------- */

export const employeeReportsAdmin = {
  departmentWise: (query: Query = {}) => adminList("/reports/employees/department-wise", query),
  designationWise: (query: Query = {}) => adminList("/reports/employees/designation-wise", query),
  employmentTypeWise: (query: Query = {}) => adminList("/reports/employees/employment-type-wise", query),
  joiningTrend: (query: Query = {}) => adminList("/reports/employees/joining-trend", query),
  list: (query: Query = {}) => adminList("/reports/employees/list", query),
  statusWise: (query: Query = {}) => adminList("/reports/employees/status-wise", query),
  summary: (query: Query = {}) => adminList("/reports/employees/summary", query),
  exportUrl: (query: Query = {}) => adminUrl("/reports/employees/export", query),
};

export const receptionAdmin = {
  checkIn: (publicId: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/reception/visits/${enc(publicId)}/check-in`, { method: "POST", body, query }),
  checkOut: (publicId: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/reception/visits/${enc(publicId)}/check-out`, { method: "POST", body, query }),
};

export const temporaryCredentialsAdmin = {
  revoke: (publicId: string | number, reason: string, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/temporary-credentials/${enc(publicId)}/revoke`, {
      method: "POST",
      body: { reason },
      query,
    }),
};

export const visitsAdminExtra = {
  history: (publicId: string | number, query: Query = {}) => adminList(`/visits/${enc(publicId)}/history`, query),
  screeningCheck: (publicId: string | number, body: Row, query?: Query) =>
    adminFetch<AdminEnvelope>(`/admin/visits/${enc(publicId)}/screening-checks`, { method: "POST", body, query }),
};
