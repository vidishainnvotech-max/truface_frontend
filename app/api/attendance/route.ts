import { NextResponse } from "next/server";
import {
  apiFetch,
  configuredTenantId,
  getSession,
  pickRows,
  pickTotal,
  resolveTenantNumericId,
  unauthorized,
  upstreamErrorResponse,
  type SessionUser,
} from "@/lib/api/server";

/** Tenant for attendance calls: explicit numeric → session tenant → env. */
function sessionTenant(user: SessionUser): number | null {
  const t = user.tenant_id ?? user.tenantId ?? null;
  return typeof t === "number" && Number.isFinite(t) ? t : configuredTenantId();
}

/**
 * GET /api/attendance — list attendance records.
 * Accepts `tenant_public_id` (resolved server-side) or numeric `tenant_id`;
 * any other query params are forwarded upstream untouched.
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
    up = await apiFetch(`/attendance${query ? `?${query}` : ""}`, { token: session.token });
  } catch {
    return NextResponse.json({ success: false, message: "Unable to reach the API server." }, { status: 502 });
  }
  if (up.authFailure) return unauthorized();
  if (!up.ok) return upstreamErrorResponse(up);

  const rows = pickRows(up.body);
  const total = pickTotal(up.body, rows.length);

  return NextResponse.json({ success: true, data: rows, total });
}
