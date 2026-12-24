import { NextResponse } from "next/server";
import {
  apiFetch,
  configuredTenantId,
  getSession,
  isNumericId,
  pickRows,
  pickTotal,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
  type SessionUser,
} from "@/lib/api/server";

function sessionTenant(user: SessionUser): number | null {
  const t = user.tenant_id ?? user.tenantId ?? null;
  return typeof t === "number" && Number.isFinite(t) ? t : configuredTenantId();
}

/**
 * GET /api/visits — list visits.
 * Accepts `tenant_public_id` (resolved server-side) or numeric `tenant_id`;
 * falls back to the session tenant, then NEXT_PUBLIC_TENANT_ID.
 * Other query params are forwarded upstream untouched.
 */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  const url = new URL(req.url);
  const tenantPublicId = url.searchParams.get("tenant_public_id");
  const directTenantId = url.searchParams.get("tenant_id");

  let tenantId: number | null = null;
  if (tenantPublicId) {
    tenantId = await resolveTenantNumericId(session.token, tenantPublicId);
    if (tenantId === null) {
      return NextResponse.json({ success: false, message: "Tenant not found." }, { status: 404 });
    }
  } else if (directTenantId && /^\d+$/.test(directTenantId)) {
    tenantId = Number(directTenantId);
  }
  tenantId ??= sessionTenant(session.user);

  const params = new URLSearchParams();
  for (const [key, value] of url.searchParams.entries()) {
    if (key === "tenant_id" || key === "tenant_public_id") continue;
    params.set(key, value);
  }
  if (tenantId !== null) params.set("tenant_id", String(tenantId));

  const query = params.toString();
  let up;
  try {
    up = await apiFetch(`/visits${query ? `?${query}` : ""}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  const rows = pickRows(up.body);
  const total = pickTotal(up.body, rows.length);

  return NextResponse.json({ success: true, data: rows, total });
}

/**
 * POST /api/visits — preregister a visit (draft).
 * Resolves tenant_id (public id → numeric, else explicit numeric, else
 * session/env) and forwards the payload verbatim otherwise.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body." }, { status: 400 });
  }

  const tenantPublicId = typeof payload.tenant_public_id === "string" ? payload.tenant_public_id : "";
  delete payload.tenant_public_id;

  let tenantId: number | null = null;
  if (tenantPublicId) {
    tenantId = await resolveTenantNumericId(session.token, tenantPublicId);
    if (tenantId === null) {
      return NextResponse.json({ success: false, message: "Tenant not found." }, { status: 404 });
    }
  } else if (isNumericId(payload.tenant_id)) {
    tenantId = Number(payload.tenant_id);
  }
  tenantId ??= sessionTenant(session.user);
  if (tenantId !== null) payload.tenant_id = tenantId;

  let up;
  try {
    up = await apiFetch("/visits", { method: "POST", token: session.token, body: payload });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  return NextResponse.json({ success: true, message: up.message, data: up.body?.data }, { status: 201 });
}
