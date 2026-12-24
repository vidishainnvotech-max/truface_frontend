import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE = "sa_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export interface SessionUser {
  id?: number;
  /** Numeric tenant id from the login response — used to scope org entity APIs. */
  tenantId?: number | null;
  /** Snake_case alias of `tenantId` (the backend is migrating to `tenant_id`). Both are kept in sync. */
  tenant_id?: number | null;
  name: string;
  email: string;
  role: string;
  username?: string;
  status?: string;
}

export interface Session {
  token: string;
  user: SessionUser;
}

export interface ApiBody {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
  data?: unknown;
  meta?: { total?: number };
  [key: string]: unknown;
}

export function apiBaseUrl(): string {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("API_BASE_URL env var is not set");
  return base.replace(/\/+$/, "");
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.token || !parsed?.user) return null;
    // Sessions minted before the `tenant_id` alias existed carry only
    // `tenantId` (or vice versa) — sync both spellings on read so no consumer
    // has to guess which one a given cookie holds.
    const tenantId = parsed.user.tenant_id ?? parsed.user.tenantId ?? null;
    parsed.user.tenantId = tenantId;
    parsed.user.tenant_id = tenantId;
    return parsed;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, session: Session) {
  res.cookies.set(SESSION_COOKIE, JSON.stringify(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function unauthorized(message = "Session expired. Please sign in again.") {
  const res = NextResponse.json({ success: false, message }, { status: 401 });
  clearSessionCookie(res);
  return res;
}

export interface UpstreamResult {
  status: number;
  ok: boolean;
  body: ApiBody | null;
  message: string;
  errors?: Record<string, string[]>;
  authFailure: boolean;
}

function asApiBody(value: unknown): ApiBody | null {
  return value && typeof value === "object" ? (value as ApiBody) : null;
}

/** Tolerant list normalizer: handles `{data: []}`, paginator `{data: [], meta}` and bare arrays. */
export function pickRows(body: ApiBody | null): unknown[] {
  if (Array.isArray(body)) return body as unknown[];
  if (!body || typeof body !== "object") return [];
  if (Array.isArray(body.data)) return body.data;
  const nested = asApiBody(body.data);
  if (Array.isArray(nested?.data)) return nested.data as unknown[];
  return [];
}

export function pickTotal(body: ApiBody | null, fallback: number): number {
  if (body && typeof body.meta?.total === "number") return body.meta.total;
  const nested = asApiBody(body?.data);
  if (nested && typeof nested.meta?.total === "number") return nested.meta.total;
  return fallback;
}

export function pickData(body: ApiBody | null): unknown {
  return body?.data ?? body;
}

export async function apiFetch(
  path: string,
  opts: { method?: string; token?: string | null; body?: unknown } = {}
): Promise<UpstreamResult> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(apiBaseUrl() + path, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new Error("Unable to reach the API server.");
  }

  const text = await res.text();
  let parsed: unknown = null;
  let nonJson = false;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      // Upstream answered with HTML (wrong host/path, undeployed backend,
      // CDN/WAF block) — never forward the raw markup as the error message.
      nonJson = true;
    }
  }
  const body = asApiBody(parsed);

  const message = nonJson
    ? `API server returned a non-JSON response (HTTP ${res.status}). Check that API_BASE_URL points to the deployed backend.`
    : typeof body?.message === "string"
      ? body.message
      : res.ok
        ? ""
        : `Request failed (${res.status})`;
  const errors = body?.errors && typeof body.errors === "object" ? body.errors : undefined;
  const authFailure = res.status === 401 || (res.status === 500 && Boolean(opts.token) && message === "Server Error");

  return { status: res.status, ok: res.ok, body, message, errors, authFailure };
}

export function upstreamErrorResponse(up: UpstreamResult): NextResponse {
  if (up.authFailure) return unauthorized();
  const status = up.status >= 400 && up.status < 500 ? up.status : 502;
  return NextResponse.json({ success: false, message: up.message, errors: up.errors }, { status });
}

/**
 * Resolve a tenant's backend numeric id from its public id (ULID) by calling
 * GET /tenants/{public_id} upstream. Org entity APIs (companies, …) require
 * the numeric tenant_id — it must never be derived client-side.
 *
 * Returns null when the tenant cannot be resolved or the response omits the id.
 */
export async function resolveTenantNumericId(token: string, tenantPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/tenants/${encodeURIComponent(tenantPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.id ?? data?.tenant_id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Numeric tenant id configured for the employee-domain APIs
 * (employees, employee-categories, employee-groups). Null when unset/invalid.
 */
export function configuredTenantId(): number | null {
  const raw = process.env.NEXT_PUBLIC_TENANT_ID;
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Resolve a company's numeric backend id from its public id (ULID) by calling
 * GET /companies/{public_id}. Child org entities (legal entities, …) require
 * the numeric company_id in their payload.
 */
export async function resolveCompanyNumericId(token: string, companyPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/companies/${encodeURIComponent(companyPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.company_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a business unit's numeric backend id from its public id (ULID) by
 * calling GET /business-units/{public_id}. Parent references
 * (parent_business_unit_id) may arrive as a ULID when the parent row had no
 * numeric id. Optional tenant/company ids are forwarded as query params to
 * match the backend's scoped single-record lookup.
 */
export async function resolveBusinessUnitNumericId(
  token: string,
  businessUnitPublicId: string,
  opts: { tenantId?: number | null; companyId?: number | null } = {}
): Promise<number | null> {
  const params = new URLSearchParams();
  if (opts.tenantId !== null && opts.tenantId !== undefined) params.set("tenant_id", String(opts.tenantId));
  if (opts.companyId !== null && opts.companyId !== undefined) params.set("company_id", String(opts.companyId));
  const qs = params.toString();
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/business-units/${encodeURIComponent(businessUnitPublicId)}${qs ? `?${qs}` : ""}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.business_unit_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a legal entity's numeric backend id from its public id (ULID) by
 * calling GET /legal-entities/{public_id}. Child org entities (branches, …)
 * reference legal entities by legal_entity_id, which may arrive as a ULID.
 */
export async function resolveLegalEntityNumericId(token: string, legalEntityPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/legal-entities/${encodeURIComponent(legalEntityPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.legal_entity_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a plant's numeric backend id from its public id (ULID) by calling
 * GET /plants/{public_id}. Locations/departments reference plants by plant_id.
 */
export async function resolvePlantNumericId(token: string, plantPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/plants/${encodeURIComponent(plantPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.plant_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a branch's numeric backend id from its public id (ULID) by calling
 * GET /branches/{public_id}. Locations/departments reference branches by
 * branch_id, which may arrive as a ULID.
 */
export async function resolveBranchNumericId(token: string, branchPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/branches/${encodeURIComponent(branchPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.branch_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a location's numeric backend id from its public id (ULID) by
 * calling GET /locations/{public_id}. Departments (location_id) and child
 * locations (parent_location_id) reference locations this way.
 */
export async function resolveLocationNumericId(token: string, locationPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/locations/${encodeURIComponent(locationPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.location_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a department's numeric backend id from its public id (ULID) by
 * calling GET /departments/{public_id}. Parent references
 * (parent_department_id) may arrive as a ULID.
 */
export async function resolveDepartmentNumericId(token: string, departmentPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/departments/${encodeURIComponent(departmentPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.department_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a building's numeric backend id from its public id (ULID) by
 * calling GET /buildings/{public_id}. Floors/zones/doors reference buildings
 * by building_id, which may arrive as a ULID.
 */
export async function resolveBuildingNumericId(token: string, buildingPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/buildings/${encodeURIComponent(buildingPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.building_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a floor's numeric backend id from its public id (ULID) by calling
 * GET /floors/{public_id}. Zones/doors reference floors by floor_id.
 */
export async function resolveFloorNumericId(token: string, floorPublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/floors/${encodeURIComponent(floorPublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.floor_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a zone's numeric backend id from its public id (ULID) by calling
 * GET /zones/{public_id}. Doors/gates reference zones by zone_id; zones
 * reference other zones via parent_zone_id.
 */
export async function resolveZoneNumericId(token: string, zonePublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/zones/${encodeURIComponent(zonePublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.zone_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

/**
 * Resolve a gate's numeric backend id from its public id (ULID) by calling
 * GET /gates/{public_id}. Doors reference their controlling gate by gate_id.
 */
export async function resolveGateNumericId(token: string, gatePublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/gates/${encodeURIComponent(gatePublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.gate_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

export async function resolveGradeNumericId(token: string, gradePublicId: string): Promise<number | null> {
  let up: UpstreamResult;
  try {
    up = await apiFetch(`/grades/${encodeURIComponent(gradePublicId)}`, { token });
  } catch {
    return null;
  }
  if (!up.ok) return null;
  const data = (up.body?.data ?? up.body) as Record<string, unknown> | null;
  const id = data?.grade_id ?? data?.id;
  if (typeof id === "number" && Number.isFinite(id)) return id;
  if (typeof id === "string" && /^\d+$/.test(id)) return Number(id);
  return null;
}

export function isNumericId(value: unknown): boolean {
  return typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value));
}

export type FkResolveResult = { ok: true; value: number | null } | { ok: false; response: NextResponse };

/**
 * Resolve one optional numeric FK on an org-entity payload: null/empty stays
 * null, numeric values pass through, ULIDs are resolved server-side via the
 * entity's `resolve*NumericId` helper. Returns a 404 NextResponse when the
 * referenced row cannot be resolved.
 */
export async function resolveOptionalFk(
  token: string,
  value: unknown,
  label: string,
  resolve: (token: string, publicId: string) => Promise<number | null>
): Promise<FkResolveResult> {
  if (value === null || value === undefined || value === "") return { ok: true, value: null };
  if (isNumericId(value)) return { ok: true, value: Number(value) };
  const id = await resolve(token, String(value));
  if (id === null) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, message: `${label} not found.` }, { status: 404 }),
    };
  }
  return { ok: true, value: id };
}
